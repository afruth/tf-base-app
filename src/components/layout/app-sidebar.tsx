"use client"

import * as React from "react"
import {
  BarChart3,
  Briefcase,
  Home,
  Layers,
  PieChart,
} from "lucide-react"

import { NavMain } from "@/components/layout/nav-main"
import { NavUser } from "@/components/layout/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useSession } from "next-auth/react"
import { useOrganization } from '@/lib/organization-context'

const data = {
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: Home,
      isActive: true,
    },
    {
      title: "Deals",
      url: "/deals",
      icon: Briefcase,
      items: [
        {
          title: "All Deals",
          url: "/deals",
        },
        {
          title: "My Deals",
          url: "/deals/my",
        },
        {
          title: "Pipeline",
          url: "/pipeline",
        },
      ],
    },
    {
      title: "Pipeline",
      url: "/pipeline",
      icon: Layers,
    },
    {
      title: "Reports",
      url: "/reports",
      icon: BarChart3,
      items: [
        {
          title: "Sales Report",
          url: "/reports/sales",
        },
        {
          title: "Activity Report",
          url: "/reports/activity",
        },
        {
          title: "Performance",
          url: "/reports/performance",
        },
      ],
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: session } = useSession()
  const { organization } = useOrganization()

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <a href="/dashboard">
                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <PieChart className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{organization?.name || "Organization"}</span>
                  <span className="truncate text-xs">Sales Pipeline</span>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={session?.user} />
      </SidebarFooter>
    </Sidebar>
  )
}