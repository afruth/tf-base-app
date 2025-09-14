"use client"

import * as React from "react"
import {
  Building,
  CreditCard,
  Mail,
  Settings,
  User,
  Users,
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
import { useOrganization } from "@/lib/organization-context"
import { hasPermission, Permission } from "@/lib/permissions"

export function SettingsSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: session } = useSession()
  const { organization } = useOrganization()

  const canManageUsers = session?.user ? hasPermission(session.user, Permission.VIEW_USERS) : false

  const navItems = [
    {
      title: "Organization",
      url: "/settings/organization",
      icon: Building,
    },
    ...(canManageUsers ? [
      {
        title: "Users",
        url: "/settings/organization/users",
        icon: Users,
      },
      {
        title: "Invitations",
        url: "/settings/organization/invitations",
        icon: Mail,
      },
    ] : []),
    {
      title: "Profile",
      url: "/settings/user/profile",
      icon: User,
    },
    {
      title: "Billing",
      url: "/settings/user/billing",
      icon: CreditCard,
    },
  ]

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <a href="/dashboard">
                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <Settings className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{organization?.name || "Organization"}</span>
                  <span className="truncate text-xs">Settings</span>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navItems} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={session?.user} />
      </SidebarFooter>
    </Sidebar>
  )
}