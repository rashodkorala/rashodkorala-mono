import * as z from "zod/mini"
import { optionalText, requiredText, webUrlOrPath } from "./fields.ts"

const entrySchema = z.object({
  /** Skills point at entries by this, so it stays the same when the entry is renamed. */
  id: z.string().check(z.minLength(1)),
  title: requiredText("Give every entry a title"),
  /** Company or client, plus any qualifier such as a place. */
  org: optionalText,
  /** Where the work was done, shown after the dates. */
  place: optionalText,
  start: requiredText("Give every entry a date"),
  /** Empty for a single date. */
  end: optionalText,
  /** One line about what the product is. Shown when there is no summary; skills match against it either way. */
  context: optionalText,
  /** What the work was, in a sentence or two. On the overview it is all a visitor reads before opening the entry. */
  summary: optionalText,
  /** Shown on the overview. Every entry is on the full CV. */
  featured: z.boolean(),
  link: z.nullable(
    z.object({
      label: requiredText("Give every entry link a label"),
      href: webUrlOrPath("Entry links must start with https:// or /"),
    }),
  ),
  /** Each the name of a skill, which makes it clickable. */
  languages: z.array(requiredText("Remove the empty language")),
  bullets: z.array(
    z.object({
      /** Shown in bold before the text. */
      label: optionalText,
      text: requiredText("Remove or fill in the empty bullet"),
      /** Heading over this bullet and the neighbours that share it, such as "Engineering Contributions". */
      group: optionalText,
      /** Left out when the entry is opened on the overview. */
      fullCvOnly: z.boolean(),
    }),
  ),
})

const skillSchema = z.object({
  name: requiredText("Give every skill a name"),
  /** Words that highlight the bullets mentioning them when the skill is picked. */
  keywords: z.array(requiredText("Remove the empty keyword")),
  /** Entries that used the skill without naming it in a bullet. */
  entryIds: z.array(z.string()),
})

/** Everything on the CV page except the name and contact details (`page_content`, page `cv`). */
export const cvSchema = z
  .object({
    intro: requiredText("Write an introduction"),
    /** A longer summary that opens the full CV. Empty to open it with the introduction. */
    profile: optionalText,
    /** Names of the few skills listed on the overview, in the order shown. */
    coreSkills: z.array(requiredText("Remove the empty core skill")),
    experience: z.array(entrySchema),
    projects: z.array(entrySchema),
    additionalExperience: z.array(entrySchema),
    skillGroups: z.array(
      z.object({ label: requiredText("Give every skill group a name"), skills: z.array(skillSchema) }),
    ),
    education: z.array(
      z.object({
        degree: requiredText("Give every education entry a degree"),
        detail: optionalText,
        school: requiredText("Give every education entry a school"),
      }),
    ),
    certifications: z.array(
      z.object({ name: requiredText("Give every certification a name"), issuer: optionalText }),
    ),
  })
  .check((context) => {
    const cv = context.value
    const entryIds = allEntries(cv).map((entry) => entry.id)
    const skills = cv.skillGroups.flatMap((group) => group.skills)
    const report = (message: string) =>
      context.issues.push({ code: "custom", input: cv, message })

    const repeatedSkill = firstRepeated(skills.map((skill) => skill.name))
    if (repeatedSkill) report(`The skill ${repeatedSkill} is listed twice`)
    if (firstRepeated(entryIds)) report("Two entries have the same id")
    const strayLink = skills.find((skill) => skill.entryIds.some((id) => !entryIds.includes(id)))
    if (strayLink) report(`The skill ${strayLink.name} points at an entry that is gone`)
    const skillNames = skills.map((skill) => skill.name)
    const unknownCore = cv.coreSkills.find((name) => !skillNames.includes(name))
    if (unknownCore) report(`The core skill ${unknownCore} is not in the skills list`)
    const repeatedCore = firstRepeated(cv.coreSkills)
    if (repeatedCore) report(`The core skill ${repeatedCore} is listed twice`)
  })

export type Cv = z.infer<typeof cvSchema>
export type CvEntry = Cv["experience"][number]
export type CvBullet = CvEntry["bullets"][number]
export type CvSkill = Cv["skillGroups"][number]["skills"][number]

export function allEntries(cv: Pick<Cv, "experience" | "projects" | "additionalExperience">): CvEntry[] {
  return [...cv.experience, ...cv.projects, ...cv.additionalExperience]
}

/** The bullets shown when an entry is opened: all of them on the full CV, fewer on the overview. */
export function bulletsFor(entry: CvEntry, view: "overview" | "full"): CvBullet[] {
  return view === "full" ? entry.bullets : entry.bullets.filter((bullet) => !bullet.fullCvOnly)
}

/** Neighbouring bullets with the same group, under one heading. The heading is empty for ungrouped bullets. */
export function groupBullets(bullets: CvBullet[]): { heading: string; bullets: CvBullet[] }[] {
  const groups: { heading: string; bullets: CvBullet[] }[] = []
  for (const bullet of bullets) {
    const last = groups.at(-1)
    if (last && last.heading === bullet.group) last.bullets.push(bullet)
    else groups.push({ heading: bullet.group, bullets: [bullet] })
  }
  return groups
}

function firstRepeated(values: string[]): string | undefined {
  return values.find((value, index) => values.indexOf(value) !== index)
}

/** Whole words only, so "CI" is not found in "specification". Case does not matter. */
function mentions(text: string, keyword: string): boolean {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu").test(text)
}

/**
 * How an entry relates to a skill: `linked` if it shows the skill at all, and which bullets to
 * emphasise (only those that name it; an entry linked as a whole emphasises none).
 */
export function skillHits(entry: CvEntry, skill: CvSkill): { linked: boolean; bullets: Set<CvBullet> } {
  const names = (text: string) => skill.keywords.some((keyword) => mentions(text, keyword))
  const bullets = new Set(entry.bullets.filter((bullet) => names(`${bullet.label}: ${bullet.text}`)))
  // A match only in the context line (e.g. "device firmware") counts for the whole entry.
  if (bullets.size === 0 && names(`${entry.context} ${entry.org}`)) {
    for (const bullet of entry.bullets) bullets.add(bullet)
  }
  const linked = bullets.size > 0 || skill.entryIds.includes(entry.id) || entry.languages.includes(skill.name)
  return { linked, bullets }
}
