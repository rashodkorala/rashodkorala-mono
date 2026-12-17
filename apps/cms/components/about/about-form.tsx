"use client"

import { useState } from "react"
import { toast } from "sonner"
import { siteLinksSchema, type SiteLink } from "@rashodkorala/site-content/links"
import { IconX } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { FormSection, ItemList, TextField } from "@/components/page-content/fields"
import { Checkbox } from "@/components/ui/checkbox"
import { validateContent } from "@/lib/validate-content"
import { saveAboutProfile } from "@/lib/actions/about"
import { mediaFolder } from "@/lib/storage/media"
import { uploadMedia } from "@/lib/storage/upload-media"
import type { AboutProfile } from "@/lib/types/about"

const DEFAULT_BIO = `I am a software engineer and entrepreneur based in St. John\u2019s, Newfoundland, recently graduated and actively building experience across product, design, and technology. I am drawn to the craft of building, where I take an idea and shape it through code and design into something that solves a real problem. I am looking for roles where I can contribute meaningfully from day one, keep learning, and build things that matter.

I [work](/projects) across the full arc from discovery to delivery, covering product design (UI/UX) and full-stack engineering, with a focus on translating complex technical ideas into outcomes that matter.

[Photography](https://photos.rashodkorala.com) runs alongside all of it, shaping how I see and communicate.`

export function AboutForm({ profile }: { profile: AboutProfile | null }) {
  const [displayName, setDisplayName] = useState(profile?.displayName || "Rashod Korala")
  const [bioMd, setBioMd] = useState(profile?.bioMd?.trim() ? profile.bioMd : DEFAULT_BIO)
  const [links, setLinks] = useState<SiteLink[]>(profile?.socialLinks ?? [])
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatarUrl || null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [clearAvatar, setClearAvatar] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(profile?.avatarUrl || null)
  const [saving, setSaving] = useState(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      // Checked before the photo uploads, so a bad link does not leave an unused file behind.
      const socialLinks = validateContent(siteLinksSchema, links)
      const avatar = avatarFile ? await uploadMedia(avatarFile, mediaFolder.aboutAvatar) : null
      const saved = await saveAboutProfile({
        displayName,
        bioMd,
        avatarUrl,
        uploadedAvatarPath: avatar?.path ?? null,
        clearAvatar,
        socialLinks,
      })
      setAvatarUrl(saved.avatarUrl)
      setAvatarFile(null)
      setClearAvatar(false)
      setPreviewUrl(saved.avatarUrl)
      toast.success("About section saved")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save about section")
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-2xl space-y-8 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">About</h1>
          <p className="text-sm text-muted-foreground">
            The home page intro, and the links on your contact page and CV. Saving updates the site right away.
          </p>
        </div>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>

      <div className="space-y-2">
        <Label htmlFor="about-name">Name</Label>
        <Input
          id="about-name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Rashod Korala"
        />
        <p className="text-xs text-muted-foreground">First word on one line, the rest on the next.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="about-bio">Bio</Label>
        <Textarea
          id="about-bio"
          value={bioMd}
          onChange={(e) => setBioMd(e.target.value)}
          rows={14}
          className="min-h-64 leading-6"
        />
        <p className="text-xs text-muted-foreground">
          A blank line starts a new paragraph. Links look like [work](/projects).
        </p>
      </div>

      <div className="space-y-3">
        <Label>Photo</Label>
        {previewUrl && (
          <div className="relative inline-block">
            <img src={previewUrl} alt="" className="h-40 w-32 rounded object-cover" />
            <button
              type="button"
              aria-label="Remove photo"
              className="absolute right-1 top-1 rounded bg-black/60 p-1"
              onClick={() => {
                setAvatarFile(null)
                setPreviewUrl(null)
                setClearAvatar(true)
              }}
            >
              <IconX className="h-3 w-3 text-white" />
            </button>
          </div>
        )}
        <Input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (!file) return
            setAvatarFile(file)
            setClearAvatar(false)
            const reader = new FileReader()
            reader.onloadend = () => setPreviewUrl(reader.result as string)
            reader.readAsDataURL(file)
          }}
        />
        <p className="text-xs text-muted-foreground">Leave this empty to keep the current portrait.</p>
      </div>

      <FormSection title="Links" hint="Shown on the contact page in this order.">
        <ItemList
          items={links}
          onChange={setLinks}
          itemName="link"
          newItem={{ label: "", url: "", group: "social", onCv: false }}
        >
          {(link, change) => (
            <>
              <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                <TextField label="Label" required value={link.label} onChange={(label) => change({ ...link, label })} />
                <TextField
                  label="Address"
                  required
                  value={link.url}
                  placeholder="https://"
                  onChange={(url) => change({ ...link, url })}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
                <label className="flex items-center gap-2">
                  Show under
                  <select
                    className="h-9 rounded-md border bg-background px-2 text-sm"
                    value={link.group}
                    onChange={(e) => change({ ...link, group: e.target.value === "work" ? "work" : "social" })}
                  >
                    <option value="social">Social</option>
                    <option value="work">Studios & portfolio</option>
                  </select>
                </label>
                <label className="flex items-center gap-2">
                  <Checkbox checked={link.onCv} onCheckedChange={(checked) => change({ ...link, onCv: checked === true })} />
                  Also on the CV
                </label>
              </div>
            </>
          )}
        </ItemList>
      </FormSection>
    </form>
  )
}
