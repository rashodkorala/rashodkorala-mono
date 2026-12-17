import assert from "node:assert/strict"
import { test } from "node:test"
import { linkText, shortUrl, siteLinksSchema } from "../src/links.ts"

test("a profile shows its account name and a site shows its address", () => {
  assert.equal(linkText({ url: "https://www.linkedin.com/in/rashodk/", group: "social" }), "rashodk")
  assert.equal(linkText({ url: "https://instagram.com/rashodk_", group: "social" }), "@rashodk_")
  assert.equal(linkText({ url: "https://www.aetherlabs.art", group: "work" }), "aetherlabs.art")
  assert.equal(linkText({ url: "https://example.com", group: "social" }), "example.com")
  assert.equal(shortUrl("https://www.linkedin.com/in/rashodk/"), "linkedin.com/in/rashodk")
})

test("links need a label and a web address", () => {
  const accepts = (label: string, url: string) =>
    siteLinksSchema.safeParse([{ label, url, group: "social", onCv: false }]).success
  assert.equal(accepts("GitHub", "https://github.com/rashodkorala"), true)
  assert.equal(accepts(" ", "https://github.com/rashodkorala"), false)
  for (const url of ["javascript:alert(1)", "github.com/rashodkorala", "/cv", "https://"]) {
    assert.equal(accepts("Link", url), false, url)
  }
})
