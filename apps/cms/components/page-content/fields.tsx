"use client"

import { useId, type ReactNode } from "react"
import { IconPlus, IconX } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { MoveButtons } from "@/components/work-editor/move-buttons"
import { moveItem, removeItem, replaceItem } from "@/lib/list-edits"
import { cn } from "@/lib/utils"

export function TextField({
  label,
  value,
  onChange,
  rows,
  hint,
  className,
  ...props
}: {
  label: string
  value: string
  onChange: (value: string) => void
  /** Makes it a text box with this many lines. */
  rows?: number
  hint?: string
  className?: string
  placeholder?: string
  required?: boolean
}) {
  const id = useId()
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {rows ? (
        <Textarea id={id} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} {...props} />
      ) : (
        <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} {...props} />
      )}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

export function CheckField({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={checked} onCheckedChange={(state) => onChange(state === true)} />
        {label}
      </label>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

export function FormSection({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="border-b pb-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

export function RemoveButton({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={`Remove ${name}`} onClick={onRemove}>
      <IconX className="h-4 w-4" />
    </Button>
  )
}

export function AddButton({ children, onAdd }: { children: ReactNode; onAdd: () => void }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={onAdd}>
      <IconPlus className="h-4 w-4" />
      {children}
    </Button>
  )
}

/** A short list whose items can be added, removed and moved. */
export function ItemList<T>({
  items,
  onChange,
  itemName,
  newItem,
  children,
}: {
  items: T[]
  onChange: (items: T[]) => void
  /** One item, in lower case: "bullet". */
  itemName: string
  newItem: T
  children: (item: T, change: (item: T) => void) => ReactNode
}) {
  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const name = `${itemName} ${index + 1}`
        return (
          <div key={index} className="rounded-lg border p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground first-letter:uppercase">{name}</span>
              <span className="flex">
                <MoveButtons
                  name={name}
                  index={index}
                  count={items.length}
                  onMove={(offset) => onChange(moveItem(items, index, offset))}
                />
                <RemoveButton name={name} onRemove={() => onChange(removeItem(items, index))} />
              </span>
            </div>
            <div className="space-y-3">{children(item, (changed) => onChange(replaceItem(items, index, changed)))}</div>
          </div>
        )
      })}
      <AddButton onAdd={() => onChange([...items, newItem])}>Add {itemName}</AddButton>
    </div>
  )
}
