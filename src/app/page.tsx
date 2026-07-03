"use client"

import { useAppStore, pageConfigs } from "@/lib/store"
import { hasPermission } from "@/lib/permissions"
import { LoginScreen } from "@/components/modules/login"
import { AppSidebar } from "@/components/modules/app-sidebar"
import { AppHeader } from "@/components/modules/app-header"
import { DashboardPage } from "@/components/modules/dashboard"
import { PatientRegisterPage } from "@/components/modules/patient-register"
import { PatientListPage } from "@/components/modules/patient-list"
import { PatientDetailPage } from "@/components/modules/patient-detail"
import { DoctorManagementPage } from "@/components/modules/doctor-management"
import { DepartmentManagementPage } from "@/components/modules/department-management"
import { OPDVisitsPage } from "@/components/modules/opd-visits"
import { TokenQueuePage } from "@/components/modules/token-queue"
import { AppointmentsPage } from "@/components/modules/appointments"
import { PrescriptionsPage } from "@/components/modules/prescriptions"
import { VitalSignsPage } from "@/components/modules/vital-signs"
import { BillingPage } from "@/components/modules/billing"
import { ReportsPage } from "@/components/modules/reports"
import { UserManagementPage } from "@/components/modules/user-management"
import { SettingsPage } from "@/components/modules/settings"
import { GlobalSearchDialog } from "@/components/modules/global-search"
import { SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { Providers } from "@/components/providers"

function PageRouter() {
  const currentPage = useAppStore((s) => s.currentPage)
  const permissions = useAppStore((s) => s.permissions)
  const pageParams = useAppStore((s) => s.pageParams)

  const renderPage = () => {
    switch (currentPage) {
      case "dashboard":
        return <DashboardPage />
      case "patient-register":
        return <PatientRegisterPage />
      case "patients":
        return <PatientListPage />
      case "patient-detail":
        return <PatientDetailPage patientId={pageParams.id} />
      case "doctors":
        return <DoctorManagementPage />
      case "departments":
        return <DepartmentManagementPage />
      case "opd-visits":
        return <OPDVisitsPage />
      case "token-queue":
        return <TokenQueuePage />
      case "appointments":
        return <AppointmentsPage />
      case "prescriptions":
        return <PrescriptionsPage />
      case "vital-signs":
        return <VitalSignsPage />
      case "billing":
        return <BillingPage />
      case "reports":
        return <ReportsPage />
      case "user-management":
        return <UserManagementPage />
      case "settings":
        return <SettingsPage />
      default:
        return <DashboardPage />
    }
  }

  const config = pageConfigs.find((c) => c.id === currentPage)
  if (config && !hasPermission(permissions, config.permission)) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-2">
          <p className="text-2xl font-semibold text-muted-foreground">Access Denied</p>
          <p className="text-muted-foreground">You don't have permission to access this page.</p>
        </div>
      </div>
    )
  }

  return renderPage()
}

export default function HomePage() {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated)

  if (!isAuthenticated) {
    return <LoginScreen />
  }

  return (
    <Providers>
      <SidebarProvider>
        <div className="flex min-h-screen w-full bg-muted/30">
          <AppSidebar />
          <div className="flex flex-col flex-1 min-w-0">
            <AppHeader />
            <main className="flex-1 p-4 md:p-6 overflow-auto">
              <PageRouter />
            </main>
          </div>
        </div>
        <GlobalSearchDialog />
        <Toaster position="top-right" />
      </SidebarProvider>
    </Providers>
  )
}