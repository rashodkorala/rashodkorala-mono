"use client"

import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { IconExternalLink } from "@tabler/icons-react"

const SITES = [
  { label: "Portfolio", url: "https://www.rashodkorala.com" },
  { label: "Photos", url: "https://photos.rashodkorala.com" },
]

function getPageTitle(pathname: string): string {
  // Remove leading slash and split by '/'
  const segments = pathname.split("/").filter(Boolean)

  // If we're at /protected, show Dashboard
  if (segments.length === 1 && segments[0] === "protected") {
    return "Dashboard"
  }

  // Get the last segment (the page name)
  const pageName = segments[segments.length - 1]

  // Map path segments to readable titles
  const titleMap: Record<string, string> = {
    dashboard: "Dashboard",
    projects: "Projects",
    satahan: "Satahan",
    about: "About",
    cv: "CV",
    "photos-about": "Photos About",
  }

  // Return mapped title or capitalize the page name
  return titleMap[pageName] || pageName.charAt(0).toUpperCase() + pageName.slice(1)
}

export function SiteHeader() {
  const pathname = usePathname()
  const pageTitle = getPageTitle(pathname)

  return (
    <header
      className="flex h-14 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear"
      style={
        {
          height: "var(--header-height, 3.5rem)",
        } as React.CSSProperties
      }
    >
      <div className="flex w-full min-w-0 items-center gap-1 px-3 sm:px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1 shrink-0" />
        <Separator
          orientation="vertical"
          className="mx-2 shrink-0 data-[orientation=vertical]:h-4"
        />
        <h1 className="min-w-0 truncate text-base font-medium">{pageTitle}</h1>
        <div className="ml-auto flex items-center gap-2">
          {SITES.map(({ label, url }) => (
            <Button key={url} variant="ghost" asChild size="sm" className="hidden sm:flex">
              <a href={url} target="_blank" rel="noreferrer">
                {label}
                <IconExternalLink />
              </a>
            </Button>
          ))}
        </div>
      </div>
    </header>
  )
}
