"use client"

import { useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"
import type { ZodMiniType } from "zod/mini"
import { SaveBar, useEditorShortcuts } from "@/components/work-editor/editor-layout"
import { validateContent } from "@/lib/validate-content"

/** The editor around one page's content: heading, checks, saving and discarding. */
export function PageForm<T>({
  title,
  description,
  saved,
  schema,
  onSave,
  children,
}: {
  title: string
  description: string
  saved: T
  schema: ZodMiniType<T>
  onSave: (content: T) => Promise<void>
  children: (content: T, update: <K extends keyof T>(key: K, value: T[K]) => void) => ReactNode
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const [content, setContent] = useState(saved)
  const [lastSaved, setLastSaved] = useState(saved)
  const [saving, setSaving] = useState(false)
  const { dirty, markSaved } = useEditorShortcuts(formRef, [content], saving)

  const update = <K extends keyof T>(key: K, value: T[K]) =>
    setContent((current) => ({ ...current, [key]: value }))

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    try {
      await onSave(validateContent(schema, content))
      setLastSaved(content)
      markSaved()
      toast.success(`${title} saved`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `${title} could not be saved`)
    } finally {
      setSaving(false)
    }
  }

  const discard = () => {
    if (window.confirm("Discard your unsaved changes?")) setContent(lastSaved)
  }

  return (
    <form ref={formRef} onSubmit={submit} className="flex min-h-full flex-1 flex-col">
      <div className="mx-auto w-full max-w-3xl flex-1 space-y-10 px-4 py-6 md:px-8">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {children(content, update)}
      </div>
      <SaveBar
        dirty={dirty}
        saving={saving}
        submitLabel="Save"
        onCancel={discard}
        cancelLabel="Discard changes"
        cancelDisabled={!dirty}
      />
    </form>
  )
}
