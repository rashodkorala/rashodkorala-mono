"use client"

import { useId, useState } from "react"
import { IconChevronDown } from "@tabler/icons-react"
import { skillHits, type Cv, type CvEntry, type CvSkill } from "@rashodkorala/site-content/cv"
import { AddButton, RemoveButton } from "@/components/page-content/fields"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MoveButtons } from "@/components/work-editor/move-buttons"
import { TagInput } from "@/components/work-editor/tag-input"
import { moveItem, removeItem, replaceItem } from "@/lib/list-edits"
import { cn } from "@/lib/utils"

type SkillGroup = Cv["skillGroups"][number]

export function CvSkillGroups({
  groups,
  entries,
  onChange,
}: {
  groups: SkillGroup[]
  entries: CvEntry[]
  onChange: (groups: SkillGroup[]) => void
}) {
  return (
    <div className="space-y-4">
      {groups.map((group, index) => {
        const name = group.label || "New group"
        return (
          <div key={index} className="space-y-3 rounded-xl border bg-card p-4">
            <div className="flex items-center gap-1">
              <Input
                aria-label={`Skill group ${index + 1} name`}
                required
                className="font-medium"
                value={group.label}
                onChange={(e) => onChange(replaceItem(groups, index, { ...group, label: e.target.value }))}
              />
              <MoveButtons
                name={name}
                index={index}
                count={groups.length}
                onMove={(offset) => onChange(moveItem(groups, index, offset))}
              />
              <RemoveButton name={name} onRemove={() => onChange(removeItem(groups, index))} />
            </div>
            <SkillList
              skills={group.skills}
              entries={entries}
              onChange={(skills) => onChange(replaceItem(groups, index, { ...group, skills }))}
            />
          </div>
        )
      })}
      <AddButton onAdd={() => onChange([...groups, { label: "", skills: [] }])}>Add group</AddButton>
    </div>
  )
}

function SkillList({
  skills,
  entries,
  onChange,
}: {
  skills: CvSkill[]
  entries: CvEntry[]
  onChange: (skills: CvSkill[]) => void
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <div className="space-y-1">
      {skills.map((skill, index) => {
        const open = index === openIndex
        const name = skill.name || "new skill"
        const usedIn = entries.filter((entry) => skillHits(entry, skill).linked).length
        return (
          <div key={index} className={cn("rounded-lg", open && "border p-2")}>
            <div className="flex items-center gap-1">
              <Input
                aria-label={`Skill ${index + 1} name`}
                required
                className="h-8 min-w-0 flex-1"
                value={skill.name}
                onChange={(e) => onChange(replaceItem(skills, index, { ...skill, name: e.target.value }))}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-expanded={open}
                aria-label={`Where ${name} is used: ${usedIn} ${usedIn === 1 ? "entry" : "entries"}`}
                onClick={() => setOpenIndex(open ? null : index)}
                className="w-28 justify-between px-2 text-xs font-normal text-muted-foreground"
              >
                {usedIn ? `${usedIn} ${usedIn === 1 ? "entry" : "entries"}` : "Not linked"}
                <IconChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
              </Button>
              <span className="hidden sm:block">
                <MoveButtons
                  name={name}
                  index={index}
                  count={skills.length}
                  onMove={(offset) => {
                    setOpenIndex(null)
                    onChange(moveItem(skills, index, offset))
                  }}
                />
              </span>
              <RemoveButton
                name={name}
                onRemove={() => {
                  setOpenIndex(null)
                  onChange(removeItem(skills, index))
                }}
              />
            </div>
            {open && (
              <SkillLinks
                skill={skill}
                entries={entries}
                onChange={(changed) => onChange(replaceItem(skills, index, changed))}
              />
            )}
          </div>
        )
      })}
      <div className="pt-2">
        <AddButton onAdd={() => onChange([...skills, { name: "", keywords: [], entryIds: [] }])}>Add skill</AddButton>
      </div>
    </div>
  )
}

function SkillLinks({
  skill,
  entries,
  onChange,
}: {
  skill: CvSkill
  entries: CvEntry[]
  onChange: (skill: CvSkill) => void
}) {
  const keywordsId = useId()
  return (
    <div className="space-y-4 px-1 pb-2 pt-4">
      <div className="space-y-1.5">
        <Label htmlFor={keywordsId}>Words to look for</Label>
        <TagInput id={keywordsId} value={skill.keywords} onChange={(keywords) => onChange({ ...skill, keywords })} />
        <p className="text-xs text-muted-foreground">Bullets with one of these words are highlighted.</p>
      </div>
      <div className="space-y-1.5">
        <p className="text-sm font-medium">Also used in</p>
        <div className="flex flex-wrap gap-2">
          {entries.map((entry) => {
            const linked = skill.entryIds.includes(entry.id)
            return (
              <Button
                key={entry.id}
                type="button"
                size="sm"
                variant={linked ? "default" : "outline"}
                aria-pressed={linked}
                className="h-auto min-h-8 whitespace-normal text-left"
                onClick={() =>
                  onChange({
                    ...skill,
                    entryIds: linked
                      ? skill.entryIds.filter((id) => id !== entry.id)
                      : [...skill.entryIds, entry.id],
                  })
                }
              >
                {entry.title || "New entry"}
              </Button>
            )
          })}
        </div>
        <p className="text-xs text-muted-foreground">For entries that used it without saying so in a bullet.</p>
      </div>
    </div>
  )
}
