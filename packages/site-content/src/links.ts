import * as z from "zod/mini"
import { requiredText, webUrl } from "./fields.ts"

/** Links saved on the CMS About page (`about_profiles.social_links`), in the order they are shown. */
export const siteLinksSchema = z.array(
  z.object({
    label: requiredText("Give every link a label"),
    url: webUrl("Links must start with https://"),
    /** `social` is a profile that is also Rashod; `work` is a studio or another site. */
    group: z.enum(["social", "work"]),
    /** Also shown at the top of the CV. */
    onCv: z.boolean(),
  }),
)

export type SiteLink = z.infer<typeof siteLinksSchema>[number]

/** "github.com/rashodkorala" for https://www.github.com/rashodkorala/ */
export function shortUrl(url: string): string {
  const { hostname, pathname } = new URL(url)
  return `${hostname.replace(/^www\./, "")}${pathname.replace(/\/+$/, "")}`
}

/** How a link reads on the contact page: the account name for a profile, the address for a site. */
export function linkText({ url, group }: Pick<SiteLink, "url" | "group">): string {
  const address = shortUrl(url)
  const account = address.split("/").at(-1) ?? ""
  if (group === "work" || account === address) return address
  return address.startsWith("instagram.com/") ? `@${account}` : account
}
