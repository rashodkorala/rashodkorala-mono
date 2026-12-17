import * as z from "zod/mini"
import { optionalText, requiredText, webUrlOrPath } from "./fields.ts"

const entrySchema = z.object({
  /** Skills point at entries by this, so it stays the same when the entry is renamed. */
  id: z.string().check(z.minLength(1)),
  title: requiredText("Give every entry a title"),
  /** Company or client, plus any qualifier such as a place. */
  org: optionalText,
  start: requiredText("Give every entry a date"),
  /** Empty for a single date. */
  end: optionalText,
  /** One line in italics about what the product is. */
  context: optionalText,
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
  })

export type Cv = z.infer<typeof cvSchema>
export type CvEntry = Cv["experience"][number]
export type CvBullet = CvEntry["bullets"][number]
export type CvSkill = Cv["skillGroups"][number]["skills"][number]

export function allEntries(cv: Pick<Cv, "experience" | "projects" | "additionalExperience">): CvEntry[] {
  return [...cv.experience, ...cv.projects, ...cv.additionalExperience]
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
