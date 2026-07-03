"use client"

import { useQuery } from "@tanstack/react-query"
import { format } from "date-fns"
import {
  Users,
  UserPlus,
  Clock,
  IndianRupee,
  AlertCircle,
  Plus,
  Search,
  CalendarDays,
  Receipt,
  ArrowRight,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAppStore } from "@/lib/store"

interface DashboardData {
  todayVisits: number
  todayNewRegistrations: number
  todayFollowUps: number
  todayIncome: number
  pendingBills: number
  doctorStats: { doctorName: string; patientCount: number }[]
  followUpsDue: {
    id: string
    dueDate: string
    notes: string
    visit: { patient: { name: string }; doctor: { name: string } }
  }[]
  recentRegistrations: {
    id: string
    uhid: string
    name: string
    age: number
    gender: string
    mobileNumber: string
    createdAt: string
  }[]
  todayAppointments: {
    id: string
    appointmentTime: string
    status: string
    patient: { name: string }
    doctor: { name: string }
  }[]
  waitingPatients: {
    id: string
    tokenNumber: number
    patient: { name: string }
    doctor: { name: string }
    visitDate: string
  }[]
  date: string
}

const statCards = [
  {
    key: "todayVisits" as const,
    label: "Today's Patients",
    icon: Users,
    color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950 dark:text-emerald-400",
  },
  {
    key: "todayNewRegistrations" as const,
    label: "New Registrations",
    icon: UserPlus,
    color: "text-amber-600 bg-amber-50 dark:bg-amber-950 dark:text-amber-400",
  },
  {
    key: "todayFollowUps" as const,
    label: "Follow-ups",
    icon: Clock,
    color: "text-violet-600 bg-violet-50 dark:bg-violet-950 dark:text-violet-400",
  },
  {
    key: "todayIncome" as const,
    label: "Today's Income",
    icon: IndianRupee,
    color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950 dark:text-emerald-400",
    isCurrency: true,
  },
  {
    key: "pendingBills" as const,
    label: "Pending Bills",
    icon: AlertCircle,
    color: "text-rose-600 bg-rose-50 dark:bg-rose-950 dark:text-rose-400",
  },
]

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-8 w-8 rounded-lg mb-3" />
              <Skeleton className="h-7 w-16 mb-1" />
              <Skeleton className="h-4 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-48 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-48 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function DashboardPage() {
  const navigate = useAppStore((s) => s.navigate)
  const refreshKey = useAppStore((s) => s.refreshKey)

  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["dashboard", refreshKey],
    queryFn: () => fetch("/api/dashboard").then((r) => r.json()),
  })

  if (isLoading) return <DashboardSkeleton />

  const dashboard = data

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            {dashboard?.date
              ? format(new Date(dashboard.date), "EEEE, MMMM d, yyyy")
              : format(new Date(), "EEEE, MMMM d, yyyy")}
          </p>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon
          const value = dashboard?.[stat.key] ?? 0
          return (
            <Card key={stat.key} className="py-4">
              <CardContent className="p-4">
                <div className={`inline-flex items-center justify-center w-8 h-8 rounded-lg ${stat.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <p className="mt-3 text-2xl font-bold">
                  {stat.isCurrency ? `₹${Number(value).toLocaleString("en-IN")}` : value}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("patient-register")}
        >
          <Plus className="w-4 h-4" />
          Register Patient
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("patients")}
        >
          <Search className="w-4 h-4" />
          Search Patient
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("appointments")}
        >
          <CalendarDays className="w-4 h-4" />
          Create Appointment
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("billing")}
        >
          <Receipt className="w-4 h-4" />
          Generate Bill
        </Button>
      </div>

      {/* Patient Queue + Follow-ups Due */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Patient Queue */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Patient Queue
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 px-4 pb-4">
            {dashboard?.waitingPatients && dashboard.waitingPatients.length > 0 ? (
              <ScrollArea className="max-h-72">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">Token</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead className="hidden sm:table-cell">Doctor</TableHead>
                      <TableHead className="w-20 text-right">Time</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dashboard.waitingPatients.map((wp) => (
                      <TableRow key={wp.id}>
                        <TableCell className="font-mono font-medium">
                          <Badge variant="secondary">{wp.tokenNumber}</Badge>
                        </TableCell>
                        <TableCell className="font-medium">
                          {wp.patient.name}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-muted-foreground">
                          {wp.doctor.name}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {wp.visitDate
                            ? format(new Date(wp.visitDate), "hh:mm a")
                            : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            ) : (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No patients in queue
              </div>
            )}
          </CardContent>
        </Card>

        {/* Follow-ups Due Today */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Follow-ups Due Today
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 px-4 pb-4">
            {dashboard?.followUpsDue && dashboard.followUpsDue.length > 0 ? (
              <ScrollArea className="max-h-72">
                <div className="space-y-1">
                  {dashboard.followUpsDue.map((fu) => (
                    <div
                      key={fu.id}
                      className="flex items-center justify-between py-2.5 px-2 rounded-lg hover:bg-accent/50 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">
                          {fu.visit.patient.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Dr. {fu.visit.doctor.name}
                          {fu.notes ? ` — ${fu.notes}` : ""}
                        </p>
                      </div>
                      <Badge variant="outline" className="ml-2 shrink-0 text-xs">
                        {fu.dueDate
                          ? format(new Date(fu.dueDate), "MMM d")
                          : "Today"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No follow-ups due today
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Registrations + Today's Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Registrations */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">
                Recent Registrations
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={() => navigate("patients")}
              >
                View All <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0 px-4 pb-4">
            {dashboard?.recentRegistrations &&
            dashboard.recentRegistrations.length > 0 ? (
              <ScrollArea className="max-h-72">
                <div className="space-y-2">
                  {dashboard.recentRegistrations.map((reg) => (
                    <div
                      key={reg.id}
                      className="flex items-center gap-3 p-2.5 rounded-lg border hover:bg-accent/30 transition-colors cursor-pointer"
                      onClick={() =>
                        navigate("patient-detail", { id: reg.id })
                      }
                    >
                      <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary text-sm font-semibold shrink-0">
                        {reg.name
                          .split(" ")
                          .map((n: string) => n[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{reg.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {reg.uhid} · {reg.gender} · {reg.age}y
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-muted-foreground">
                          {reg.mobileNumber}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {reg.createdAt
                            ? format(new Date(reg.createdAt), "hh:mm a")
                            : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No recent registrations
              </div>
            )}
          </CardContent>
        </Card>

        {/* Today's Appointments */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">
                Today&apos;s Appointments
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={() => navigate("appointments")}
              >
                View All <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0 px-4 pb-4">
            {dashboard?.todayAppointments &&
            dashboard.todayAppointments.length > 0 ? (
              <ScrollArea className="max-h-72">
                <div className="space-y-1">
                  {dashboard.todayAppointments.map((appt) => {
                    const statusVariant =
                      appt.status === "completed"
                        ? "default"
                        : appt.status === "cancelled"
                          ? "destructive"
                          : appt.status === "in_progress"
                            ? "secondary"
                            : "outline"
                    return (
                      <div
                        key={appt.id}
                        className="flex items-center justify-between py-2.5 px-2 rounded-lg hover:bg-accent/50 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">
                            {appt.patient.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Dr. {appt.doctor.name}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="text-xs text-muted-foreground hidden sm:inline">
                            {appt.appointmentTime
                              ? format(
                                  new Date(appt.appointmentTime),
                                  "hh:mm a"
                                )
                              : ""}
                          </span>
                          <Badge
                            variant={statusVariant}
                            className="capitalize text-xs"
                          >
                            {appt.status.replace(/_/g, " ")}
                          </Badge>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </ScrollArea>
            ) : (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No appointments today
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}