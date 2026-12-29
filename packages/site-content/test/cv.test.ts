import assert from "node:assert/strict"
import { test } from "node:test"
import { bulletsFor, cvSchema, groupBullets, skillHits, type CvBullet, type CvEntry, type CvSkill } from "../src/cv.ts"

const bullet = (changes: Partial<CvBullet> = {}): CvBullet => ({
  label: "",
  text: "Did the work.",
  group: "",
  fullCvOnly: false,
  ...changes,
})
const entry = (changes: Partial<CvEntry> = {}): CvEntry => ({
  id: "moov",
  title: "Intern",
  org: "MOOV",
  place: "",
  start: "Aug 2026",
  end: "",
  context: "",
  summary: "",
  featured: true,
  link: null,
  languages: [],
  bullets: [
    bullet({ label: "Testing", text: "Wrote contract tests in CI." }),
    bullet({ text: "Built a specification for Next.js pages." }),
  ],
  ...changes,
})
const skill = (changes: Partial<CvSkill>): CvSkill => ({ name: "Skill", keywords: [], entryIds: [], ...changes })
const cv = (changes = {}) => ({
  intro: "Hello",
  profile: "",
  coreSkills: [],
  experience: [entry()],
  projects: [],
  additionalExperience: [],
  skillGroups: [],
  education: [],
  certifications: [],
  ...changes,
})

test("a keyword highlights only the bullets that contain it as a whole word", () => {
  const moov = entry()
  const hits = skillHits(moov, skill({ keywords: ["ci"] }))
  assert.equal(hits.linked, true)
  assert.deepEqual([...hits.bullets], [moov.bullets[0]])
})

test("punctuation in a keyword is matched as written", () => {
  assert.equal(skillHits(entry(), skill({ keywords: ["Next.js"] })).bullets.size, 1)
  assert.equal(skillHits(entry(), skill({ keywords: ["Next-js"] })).linked, false)
})

test("a keyword found only in the context line counts for the whole entry", () => {
  assert.equal(skillHits(entry({ context: "Embedded firmware" }), skill({ keywords: ["firmware"] })).bullets.size, 2)
})

test("a language or a direct link marks the entry without emphasising a bullet", () => {
  const byLanguage = skillHits(entry({ languages: ["Swift"] }), skill({ name: "Swift" }))
  const byId = skillHits(entry(), skill({ entryIds: ["moov"] }))
  for (const hits of [byLanguage, byId]) {
    assert.equal(hits.linked, true)
    assert.equal(hits.bullets.size, 0)
  }
})

test("a CV with a script link, a missing title or a repeated skill is refused", () => {
  const refuses = (content: unknown, message: string) =>
    assert.equal(cvSchema.safeParse(content).error?.issues[0].message, message)

  refuses(
    cv({ experience: [entry({ link: { label: "Site", href: "javascript:alert(1)" } })] }),
    "Entry links must start with https:// or /",
  )
  refuses(cv({ experience: [entry({ title: "  " })] }), "Give every entry a title")
  refuses(
    cv({ skillGroups: [{ label: "A", skills: [skill({ name: "Go" }), skill({ name: "Go" })] }] }),
    "The skill Go is listed twice",
  )
  refuses(
    cv({ skillGroups: [{ label: "A", skills: [skill({ name: "Go", entryIds: ["gone"] })] }] }),
    "The skill Go points at an entry that is gone",
  )
  refuses(cv({ coreSkills: ["AWS"] }), "The core skill AWS is not in the skills list")
  refuses(
    cv({ coreSkills: ["Go", "Go"], skillGroups: [{ label: "A", skills: [skill({ name: "Go" })] }] }),
    "The core skill Go is listed twice",
  )
  assert.equal(cvSchema.safeParse(cv()).success, true)
})

test("a CV saved before the overview existed is refused, not shown with its overview empty", () => {
  const { coreSkills: _coreSkills, ...before } = cv()
  assert.equal(cvSchema.safeParse(before).success, false)
})

test("the overview leaves out bullets kept for the full CV", () => {
  const kept = bullet({ text: "Shipped the app." })
  const moov = entry({ bullets: [kept, bullet({ text: "Set up monitoring.", fullCvOnly: true })] })
  assert.deepEqual(bulletsFor(moov, "overview"), [kept])
  assert.deepEqual(bulletsFor(moov, "full"), moov.bullets)
})

test("neighbouring bullets with the same group share one heading", () => {
  const bullets = [
    bullet({ group: "Product" }),
    bullet({ group: "Product" }),
    bullet({ group: "Engineering" }),
    bullet({ group: "" }),
  ]
  assert.deepEqual(
    groupBullets(bullets).map((group) => [group.heading, group.bullets.length]),
    [["Product", 2], ["Engineering", 1], ["", 1]],
  )
})
