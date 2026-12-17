"use client"

import { useId, useState } from "react"
import { IconChevronDown } from "@tabler/icons-react"
import type { CvEntry } from "@rashodkorala/site-content/cv"
import { AddButton, ItemList, RemoveButton, TextField } from "@/components/page-content/fields"
import { Label } from "@/components/ui/label"
import { MoveButtons } from "@/components/work-editor/move-buttons"
import { TagInput } from "@/components/work-editor/tag-input"
import { moveItem, removeItem, replaceItem } from "@/lib/list-edits"
import { cn } from "@/lib/utils"

const newEntry = (): CvEntry => ({
  id: crypto.randomUUID(),
  title: "",
  org: "",
  start: "",
  end: "",
  context: "",
  link: null,
  languages: [],
  bullets: [{ label: "", text: "" }],
})

export function CvEntryList({
  entries,
  onChange,
  onRemoved,
}: {
  entries: CvEntry[]
  onChange: (entries: CvEntry[]) => void
  onRemoved: (id: string) => void
}) {
  const [openId, setOpenId] = useState<string | null>(null)

  return (
    <div className="space-y-3">
      {entries.map((entry, index) => {
        const open = entry.id === openId
        const name = entry.title || "New entry"
        const dates = [entry.start, entry.end].filter(Boolean).join(" - ")
        return (
          <div key={entry.id} className="rounded-xl border bg-card">
            <div className="flex items-center gap-1 py-2 pl-4 pr-2">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : entry.id)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <IconChevronDown
                  className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {[dates, entry.org].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </button>
              <MoveButtons
                name={name}
                index={index}
                count={entries.length}
                onMove={(offset) => onChange(moveItem(entries, index, offset))}
              />
              <RemoveButton
                name={name}
                onRemove={() => {
                  onChange(removeItem(entries, index))
                  onRemoved(entry.id)
                }}
              />
            </div>
            {open && (
              <div className="border-t p-4">
                <EntryFields entry={entry} onChange={(changed) => onChange(replaceItem(entries, index, changed))} />
              </div>
            )}
          </div>
        )
      })}
      <AddButton
        onAdd={() => {
          const entry = newEntry()
          onChange([entry, ...entries])
          setOpenId(entry.id)
        }}
      >
        Add entry at the top
      </AddButton>
    </div>
  )
}

function EntryFields({ entry, onChange }: { entry: CvEntry; onChange: (entry: CvEntry) => void }) {
  const languagesId = useId()
  const set = (changes: Partial<CvEntry>) => onChange({ ...entry, ...changes })
  const setLink = (changes: Partial<NonNullable<CvEntry["link"]>>) => {
    const link = { label: "", href: "", ...entry.link, ...changes }
    set({ link: link.label || link.href ? link : null })
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Title" required value={entry.title} onChange={(title) => set({ title })} />
        <TextField
          label="Company or kind of project"
          value={entry.org}
          onChange={(org) => set({ org })}
          placeholder="Company · St. John's, NL"
        />
        <TextField label="From" required value={entry.start} onChange={(start) => set({ start })} placeholder="Aug 2026" />
        <TextField
          label="To"
          value={entry.end}
          onChange={(end) => set({ end })}
          placeholder="Present, or empty for one date"
        />
      </div>
      <TextField
        label="About the product, in one line"
        value={entry.context}
        onChange={(context) => set({ context })}
        hint="Shown in italics under the company."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Link text"
          value={entry.link?.label ?? ""}
          onChange={(label) => setLink({ label })}
          placeholder="Project page"
        />
        <TextField
          label="Link address"
          value={entry.link?.href ?? ""}
          onChange={(href) => setLink({ href })}
          placeholder="https:// or /projects/name"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={languagesId}>Languages</Label>
        <TagInput id={languagesId} value={entry.languages} onChange={(languages) => set({ languages })} />
        <p className="text-xs text-muted-foreground">
          Use the same name as in Skills, so visitors can click it.
        </p>
      </div>
      <div className="space-y-1.5">
        <p className="text-sm font-medium">Bullets</p>
        <ItemList
          items={entry.bullets}
          onChange={(bullets) => set({ bullets })}
          itemName="bullet"
          newItem={{ label: "", text: "" }}
        >
          {(bullet, change) => (
            <>
              <TextField
                label="Bold start (optional)"
                value={bullet.label}
                onChange={(label) => change({ ...bullet, label })}
              />
              <TextField
                label="Text"
                required
                rows={3}
                value={bullet.text}
                onChange={(text) => change({ ...bullet, text })}
              />
            </>
          )}
        </ItemList>
      </div>
    </div>
  )
}
