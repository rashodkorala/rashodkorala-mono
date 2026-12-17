"use client"

import { allEntries, cvSchema, type Cv } from "@rashodkorala/site-content/cv"
import { CvEntryList } from "@/components/page-content/cv-entry-list"
import { CvSkillGroups } from "@/components/page-content/cv-skill-groups"
import { FormSection, ItemList, TextField } from "@/components/page-content/fields"
import { PageForm } from "@/components/page-content/page-form"
import { saveCv } from "@/lib/actions/page-content"

const ENTRY_SECTIONS = [
  { key: "experience", title: "Professional experience" },
  { key: "projects", title: "Selected projects" },
  { key: "additionalExperience", title: "Additional experience" },
] as const

export function CvForm({ saved }: { saved: Cv }) {
  return (
    <PageForm
      title="CV"
      description="The CV page on your portfolio. Saving updates the site right away. Your name, place and email are fixed; the links at the top come from the About page."
      saved={saved}
      schema={cvSchema}
      onSave={saveCv}
    >
      {(cv, update) => {
        /** Skills can point at an entry, so a removed one is taken out of them too. */
        const forgetEntry = (id: string) =>
          update(
            "skillGroups",
            cv.skillGroups.map((group) => ({
              ...group,
              skills: group.skills.map((skill) => ({
                ...skill,
                entryIds: skill.entryIds.filter((entryId) => entryId !== id),
              })),
            }))
          )

        return (
          <>
            <FormSection title="Introduction">
              <TextField label="Text" required rows={5} value={cv.intro} onChange={(value) => update("intro", value)} />
            </FormSection>

            {ENTRY_SECTIONS.map(({ key, title }) => (
              <FormSection key={key} title={title}>
                <CvEntryList entries={cv[key]} onChange={(entries) => update(key, entries)} onRemoved={forgetEntry} />
              </FormSection>
            ))}

            <FormSection
              title="Skills"
              hint="Visitors can click a skill to highlight where you used it. One that is linked to nothing shows as plain text."
            >
              <CvSkillGroups
                groups={cv.skillGroups}
                entries={allEntries(cv)}
                onChange={(groups) => update("skillGroups", groups)}
              />
            </FormSection>

            <FormSection title="Education">
              <ItemList
                items={cv.education}
                onChange={(items) => update("education", items)}
                itemName="degree"
                newItem={{ degree: "", detail: "", school: "" }}
              >
                {(item, change) => (
                  <>
                    <TextField label="Degree" required value={item.degree} onChange={(degree) => change({ ...item, degree })} />
                    <TextField label="Second line" value={item.detail} onChange={(detail) => change({ ...item, detail })} />
                    <TextField
                      label="School and date"
                      required
                      value={item.school}
                      onChange={(school) => change({ ...item, school })}
                    />
                  </>
                )}
              </ItemList>
            </FormSection>

            <FormSection title="Certifications">
              <ItemList
                items={cv.certifications}
                onChange={(items) => update("certifications", items)}
                itemName="certification"
                newItem={{ name: "", issuer: "" }}
              >
                {(item, change) => (
                  <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
                    <TextField label="Name" required value={item.name} onChange={(name) => change({ ...item, name })} />
                    <TextField label="From" value={item.issuer} onChange={(issuer) => change({ ...item, issuer })} />
                  </div>
                )}
              </ItemList>
            </FormSection>
          </>
        )
      }}
    </PageForm>
  )
}
