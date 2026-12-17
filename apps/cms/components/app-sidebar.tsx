"use client"

import * as React from "react"
import {
  IconUser,
  IconDashboard,
  IconCode,
  IconFileCv,
  IconCamera,
  IconNews,
} from "@tabler/icons-react"

import Link from "next/link"
import { Mark } from "@rashodkorala/brand/mark"
import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
const data = {
  navMain: [
    {
      title: "Dashboard",
      url: "/protected/dashboard",
      icon: IconDashboard,
    },
    {
      title: "Projects",
      url: "/protected/projects",
      icon: IconCode,
    },
    {
      title: "Satahan",
      url: "/protected/satahan",
      icon: IconNews,
    },
    {
      title: "About",
      url: "/protected/about",
      icon: IconUser,
    },
    {
      title: "CV",
      url: "/protected/cv",
      icon: IconFileCv,
    },
    {
      title: "Photos About",
      url: "/protected/photos-about",
      icon: IconCamera,
    },
  ],
}

export function AppSidebar({
  collapsible = "offcanvas",
  variant = "inset",
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible={collapsible} variant={variant} {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link href="/protected/dashboard" aria-label="Rashod Korala, dashboard">
                <Mark className="!h-5 !w-auto" title="" />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}
