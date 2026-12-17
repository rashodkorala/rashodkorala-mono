import assert from "node:assert/strict"
import { test } from "node:test"
import { cvSchema, skillHits, type CvEntry, type CvSkill } from "../src/cv.ts"

const entry = (changes: Partial<CvEntry> = {}): CvEntry => ({
  id: "moov",
  title: "Intern",
  org: "MOOV",
  start: "Aug 2026",
  end: "",
  context: "",
  link: null,
  languages: [],
  bullets: [
    { label: "Testing", text: "Wrote contract tests in CI." },
    { label: "", text: "Built a specification for Next.js pages." },
  ],
  ...changes,
})
const skill = (changes: Partial<CvSkill>): CvSkill => ({ name: "Skill", keywords: [], entryIds: [], ...changes })
const cv = (changes = {}) => ({
  intro: "Hello",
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
  assert.equal(cvSchema.safeParse(cv()).success, true)
})
