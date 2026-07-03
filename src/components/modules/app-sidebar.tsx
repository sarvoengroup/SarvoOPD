"use client"

import { useAppStore, pageConfigs } from "@/lib/store"
import { hasPermission } from "@/lib/permissions"
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter } from "@/components/ui/sidebar"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  LayoutDashboard, UserPlus, Users, ClipboardList, ListOrdered,
  CalendarDays, FileText, HeartPulse, Receipt, BarChart3,
  Stethoscope, Building2, UserCog, Settings, type LucideIcon
} from "lucide-react"

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard, UserPlus, Users, ClipboardList, ListOrdered,
  CalendarDays, FileText, HeartPulse, Receipt, BarChart3,
  Stethoscope, Building2, UserCog, Settings,
}

export function AppSidebar() {
  const { currentPage, navigate, user, permissions, logout } = useAppStore()
  const isMobile = useIsMobile()

  const groups: Record<string, typeof pageConfigs> = {}
  for (const config of pageConfigs) {
    if (!hasPermission(permissions, config.permission)) continue
    const group = config.group || "Main"
    if (!groups[group]) groups[group] = []
    groups[group].push(config)
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground shrink-0">
            <Stethoscope className="w-4 h-4" />
          </div>
          <div className="overflow-hidden">
            <h2 className="font-semibold text-sm leading-tight">OPD Management</h2>
            <p className="text-xs text-muted-foreground truncate">Hospital System</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {Object.entries(groups).map(([group, configs]) => (
          <SidebarGroup key={group}>
            {group !== "Main" && <SidebarGroupLabel>{group}</SidebarGroupLabel>}
            <SidebarMenu>
              {configs.map((config) => {
                const Icon = iconMap[config.icon] || LayoutDashboard
                const isActive = currentPage === config.id
                return (
                  <SidebarMenuItem key={config.id}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => {
                        navigate(config.id as never)
                        if (isMobile) {
                          const sidebar = document.querySelector('[data-sidebar="sidebar"]') as HTMLElement
                          sidebar?.querySelector('[data-sidebar="close"]')?.dispatchEvent(new Event("click"))
                        }
                      }}
                      tooltip={config.label}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{config.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="p-2">
        <div className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent cursor-pointer" onClick={logout}>
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-xs">
              {user?.name?.split(" ").map((n) => n[0]).join("").slice(0, 2) || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0 overflow-hidden">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground capitalize truncate">{user?.role?.replace("_", " ")}</p>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}