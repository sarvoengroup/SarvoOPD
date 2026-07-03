"use client"

import { useAppStore } from "@/lib/store"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Search, LogOut, Bell } from "lucide-react"
import { useRouter } from "next/navigation"

export function AppHeader() {
  const { user, setSearchOpen, currentPage, goBack, permissions } = useAppStore()

  const pageTitle = {
    dashboard: "Dashboard",
    "patient-register": "Register New Patient",
    patients: "Patient List",
    "patient-detail": "Patient Details",
    doctors: "Doctor Management",
    departments: "Department Management",
    "opd-visits": "OPD Visits",
    "token-queue": "Token Queue",
    appointments: "Appointments",
    prescriptions: "Prescriptions",
    "vital-signs": "Vital Signs",
    billing: "Billing",
    reports: "Reports",
    "user-management": "User Management",
    settings: "Settings",
  }[currentPage] || "Dashboard"

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 md:px-6">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="h-6" />
      <h1 className="font-semibold text-lg">{pageTitle}</h1>
      <div className="flex-1" />
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="hidden md:flex gap-2 w-64 justify-start text-muted-foreground"
          onClick={() => setSearchOpen(true)}
        >
          <Search className="h-4 w-4" />
          <span className="text-sm">Search patients...</span>
          <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
            <span className="text-xs">Ctrl+K</span>
          </kbd>
        </Button>
        <Button variant="outline" size="icon" className="md:hidden" onClick={() => setSearchOpen(true)}>
          <Search className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon">
          <Bell className="h-4 w-4" />
        </Button>
      </div>
    </header>
  )
}