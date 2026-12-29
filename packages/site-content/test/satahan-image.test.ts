import assert from "node:assert/strict"
import { test } from "node:test"
import { entryImage, mediaUrl } from "../src/satahan-image.ts"

test("an entry's picture is its cover, else its first gallery image, else its body's first image", () => {
  const body = "Intro\n\n```\n![not this](code.png)\n```\n\n![first](case-studies/x/assets/a.png \"A\")"
  assert.deepEqual(entryImage({ cover_path: " case-studies/x/cover/c.jpg ", gallery: ["g.png"], content_md: body }), {
    source: "case-studies/x/cover/c.jpg",
    variant: "hero",
  })
  assert.deepEqual(entryImage({ cover_path: null, gallery: [null, " ", "g.png"], content_md: body }), {
    source: "g.png",
    variant: "hero",
  })
  assert.deepEqual(entryImage({ cover_path: "", gallery: [], content_md: body }), {
    source: "case-studies/x/assets/a.png",
    variant: "inline",
  })
  assert.deepEqual(entryImage({ content_md: '<p><img alt="" src="/about.jpg"></p>' }), { source: "/about.jpg", variant: "inline" })
  assert.equal(entryImage({ cover_path: null, gallery: null, content_md: "No pictures." }), null)
})

test("stored sources resolve to public URLs", () => {
  const supabase = "https://abc.supabase.co/"
  assert.equal(mediaUrl("case-studies/x/share/1.png", supabase), "https://abc.supabase.co/storage/v1/object/public/media/case-studies/x/share/1.png")
  assert.equal(mediaUrl("storage/v1/object/public/media/a.png", supabase), "https://abc.supabase.co/storage/v1/object/public/media/a.png")
  assert.equal(mediaUrl("https://example.com/a.png", supabase), "https://example.com/a.png")
  assert.equal(mediaUrl("/about.jpg", supabase), "/about.jpg")
  assert.equal(mediaUrl("  ", supabase), "")
})
