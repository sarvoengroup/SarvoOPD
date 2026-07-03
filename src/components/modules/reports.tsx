"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { format, startOfMonth, endOfMonth } from "date-fns"
import {
  BarChart3, Calendar, Users, IndianRupee, UserPlus,
  ArrowRightLeft, Stethoscope, TrendingUp
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts"

// Types
interface DailyReport {
  type: "daily"
  date: string
  totalVisits: number
  totalIncome: number
  newRegistrations: number
  followUps: number
  visitList: DailyVisit[]
  doctorWise: { doctorId: string; doctorName: string; count: number }[]
}

interface DailyVisit {
  id: string
  opdNumber: string
  tokenNumber?: number
  visitDate: string
  status: string
  chiefComplaint?: string
  patient: { id: string; name: string; uhid: string; gender: string; age?: number }
  doctor: { id: string; name: string; qualification?: string }
  department?: { id: string; name: string } | null
}

interface MonthlyReport {
  type: "monthly"
  date: string
  totalVisits: number
  totalIncome: number
  newRegistrations: number
  dailyBreakdown: { date: string; count: number; income: number }[]
}

interface DoctorReport {
  type: "doctor"
  date: string
  doctors: {
    doctorId: string
    doctorName: string
    qualification?: string
    department?: string
    totalPatients: number
    totalRevenue: number
    workingDays: number
    avgDailyPatients: number
  }[]
}

function StatCard({ icon: Icon, label, value, subtext, className = "" }: {
  icon: React.ElementType
  label: string
  value: string | number
  subtext?: string
  className?: string
}) {
  return (
    <Card className={className}>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 text-primary shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground truncate">{label}</p>
            <p className="text-xl font-bold leading-tight">{value}</p>
            {subtext && <p className="text-xs text-muted-foreground truncate">{subtext}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function ReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground">Analyze your hospital&apos;s performance and statistics</p>
      </div>

      <Tabs defaultValue="daily" className="space-y-6">
        <TabsList>
          <TabsTrigger value="daily" className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            <span className="hidden sm:inline">Daily Report</span>
            <span className="sm:hidden">Daily</span>
          </TabsTrigger>
          <TabsTrigger value="monthly" className="flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4" />
            <span className="hidden sm:inline">Monthly Report</span>
            <span className="sm:hidden">Monthly</span>
          </TabsTrigger>
          <TabsTrigger value="doctor" className="flex items-center gap-1.5">
            <Stethoscope className="w-4 h-4" />
            <span className="hidden sm:inline">Doctor Report</span>
            <span className="sm:hidden">Doctor</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="daily">
          <DailyReportTab />
        </TabsContent>
        <TabsContent value="monthly">
          <MonthlyReportTab />
        </TabsContent>
        <TabsContent value="doctor">
          <DoctorReportTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function DailyReportTab() {
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"))

  const { data: report, isLoading, refetch } = useQuery({
    queryKey: ["reports", "daily", date],
    queryFn: async () => {
      const res = await fetch(`/api/reports?type=daily&date=${date}`)
      if (!res.ok) throw new Error("Failed to fetch daily report")
      return res.json() as Promise<DailyReport>
    },
  })

  const statusColors: Record<string, string> = {
    waiting: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
    in_consultation: "bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-400",
    completed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
  }

  return (
    <div className="space-y-6">
      {/* Date Picker */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <Label htmlFor="dailyDate" className="font-medium shrink-0">Report Date</Label>
            <Input
              id="dailyDate"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full sm:w-auto"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setDate(format(new Date(), "yyyy-MM-dd"))
              }}
            >
              Today
            </Button>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : report ? (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={Users}
              label="Total OPD Patients"
              value={report.totalVisits}
            />
            <StatCard
              icon={IndianRupee}
              label="Total Income"
              value={`₹${report.totalIncome.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
            />
            <StatCard
              icon={UserPlus}
              label="New Registrations"
              value={report.newRegistrations}
            />
            <StatCard
              icon={ArrowRightLeft}
              label="Follow-ups"
              value={report.followUps}
            />
          </div>

          {/* Doctor-wise breakdown */}
          {report.doctorWise && report.doctorWise.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Doctor-wise Breakdown</CardTitle>
                <CardDescription>
                  {format(new Date(date), "dd MMMM yyyy")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {report.doctorWise.map((d) => (
                    <div
                      key={d.doctorId}
                      className="p-3 rounded-lg border bg-card hover:shadow-sm transition-shadow"
                    >
                      <p className="font-medium text-sm truncate">{d.doctorName}</p>
                      <p className="text-2xl font-bold mt-1">{d.count}</p>
                      <p className="text-xs text-muted-foreground">patients</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Visit List Table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">All Visits</CardTitle>
              <CardDescription>
                {report.visitList?.length || 0} visits on {format(new Date(date), "dd MMMM yyyy")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {report.visitList && report.visitList.length > 0 ? (
                <div className="max-h-96 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-16">Token</TableHead>
                        <TableHead>OPD No</TableHead>
                        <TableHead>Patient</TableHead>
                        <TableHead className="hidden sm:table-cell">Doctor</TableHead>
                        <TableHead className="hidden md:table-cell">Complaint</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.visitList.map((v) => (
                        <TableRow key={v.id}>
                          <TableCell className="font-mono">#{v.tokenNumber || "-"}</TableCell>
                          <TableCell className="font-mono text-xs">{v.opdNumber}</TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium text-sm">{v.patient?.name}</p>
                              <p className="text-xs text-muted-foreground">{v.patient?.uhid}</p>
                            </div>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-sm">
                            {v.doctor?.name}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm max-w-[200px] truncate">
                            {v.chiefComplaint || "-"}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={statusColors[v.status] || ""}
                            >
                              {v.status.replace("_", " ")}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No visits found for this date.
                </p>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p>Select a date to view the daily report</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function MonthlyReportTab() {
  const now = new Date()
  const monthStr = format(now, "yyyy-MM")
  const [date, setDate] = useState(monthStr + "-01")

  const { data: report, isLoading } = useQuery({
    queryKey: ["reports", "monthly", date],
    queryFn: async () => {
      const res = await fetch(`/api/reports?type=monthly&date=${date}`)
      if (!res.ok) throw new Error("Failed to fetch monthly report")
      return res.json() as Promise<MonthlyReport>
    },
  })

  const chartData = (report?.dailyBreakdown || []).map((d) => ({
    date: format(new Date(d.date), "dd MMM"),
    Patients: d.count,
    Income: d.income,
  }))

  const monthLabel = format(new Date(date), "MMMM yyyy")

  return (
    <div className="space-y-6">
      {/* Month Picker */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <Label htmlFor="monthPicker" className="font-medium shrink-0">Report Month</Label>
            <Input
              id="monthPicker"
              type="month"
              value={date.slice(0, 7)}
              onChange={(e) => setDate(e.target.value + "-01")}
              className="w-full sm:w-auto"
            />
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : report ? (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard
              icon={Users}
              label="Total Patients"
              value={report.totalVisits}
              subtext={monthLabel}
            />
            <StatCard
              icon={IndianRupee}
              label="Total Income"
              value={`₹${report.totalIncome.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
              subtext={monthLabel}
            />
            <StatCard
              icon={UserPlus}
              label="New Registrations"
              value={report.newRegistrations}
              subtext={monthLabel}
            />
          </div>

          {/* Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Daily Breakdown</CardTitle>
              <CardDescription>Patient count and income trend for {monthLabel}</CardDescription>
            </CardHeader>
            <CardContent>
              {chartData.length > 0 ? (
                <div className="h-[350px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11 }}
                        className="fill-muted-foreground"
                      />
                      <YAxis
                        yAxisId="left"
                        tick={{ fontSize: 11 }}
                        className="fill-muted-foreground"
                        label={{ value: "Patients", angle: -90, position: "insideLeft", fontSize: 12 }}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        tick={{ fontSize: 11 }}
                        className="fill-muted-foreground"
                        label={{ value: "Income (₹)", angle: 90, position: "insideRight", fontSize: 12 }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--popover))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                      />
                      <Legend />
                      <Bar
                        yAxisId="left"
                        dataKey="Patients"
                        fill="hsl(var(--primary))"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={40}
                      />
                      <Bar
                        yAxisId="right"
                        dataKey="Income"
                        fill="hsl(142, 71%, 45%)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={40}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex items-center justify-center h-[350px] text-muted-foreground">
                  <div className="text-center">
                    <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p>No data available for this month</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p>Select a month to view the report</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function DoctorReportTab() {
  const now = new Date()
  const monthStr = format(now, "yyyy-MM")
  const [date, setDate] = useState(monthStr + "-01")

  const { data: report, isLoading } = useQuery({
    queryKey: ["reports", "doctor", date],
    queryFn: async () => {
      const res = await fetch(`/api/reports?type=doctor&date=${date}`)
      if (!res.ok) throw new Error("Failed to fetch doctor report")
      return res.json() as Promise<DoctorReport>
    },
  })

  const monthLabel = format(new Date(date), "MMMM yyyy")

  return (
    <div className="space-y-6">
      {/* Month Picker */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <Label htmlFor="doctorMonth" className="font-medium shrink-0">Report Month</Label>
            <Input
              id="doctorMonth"
              type="month"
              value={date.slice(0, 7)}
              onChange={(e) => setDate(e.target.value + "-01")}
              className="w-full sm:w-auto"
            />
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-96" />
      ) : report && report.doctors && report.doctors.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Doctor Performance Report</CardTitle>
            <CardDescription>{monthLabel}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Doctor Name</TableHead>
                    <TableHead className="hidden sm:table-cell">Qualification</TableHead>
                    <TableHead className="text-right">Total Patients</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="hidden md:table-cell text-right">Working Days</TableHead>
                    <TableHead className="hidden md:table-cell text-right">Avg Daily</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.doctors.map((d) => (
                    <TableRow key={d.doctorId}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary shrink-0">
                            <Stethoscope className="w-4 h-4" />
                          </div>
                          <span className="font-medium text-sm">{d.doctorName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                        {d.qualification || "-"}
                      </TableCell>
                      <TableCell className="text-right font-medium">{d.totalPatients}</TableCell>
                      <TableCell className="text-right font-medium">
                        ₹{d.totalRevenue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-right text-sm">
                        {d.workingDays}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-right text-sm">
                        {d.avgDailyPatients}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Stethoscope className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p>No doctor data available for this month</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}