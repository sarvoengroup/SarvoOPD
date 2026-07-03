"use client"

import { useQuery } from "@tanstack/react-query"
import { format } from "date-fns"
import {
  ArrowLeft,
  Pencil,
  Phone,
  MapPin,
  Droplets,
  Calendar,
  Hash,
  User,
  FileText,
  HeartPulse,
  Receipt,
  CalendarDays,
  Pill,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAppStore } from "@/lib/store"

/* ---------- Types ---------- */

interface PatientDetail {
  id: string
  uhid: string
  name: string
  age: number
  gender: string
  mobileNumber: string
  address: string
  bloodGroup: string
  dateOfBirth: string
  aadhaarNumber: string
  emergencyContactName: string
  emergencyContactNumber: string
  createdAt: string
  opdVisits: OpdVisit[]
  appointments: Appointment[]
  prescriptions: Prescription[]
  vitals: VitalRecord[]
  bills: Bill[]
}

interface OpdVisit {
  id: string
  visitDate: string
  diagnosis: string
  status: string
  tokenNumber: number
  doctor: { name: string }
  prescriptions: { id: string }[]
}

interface Prescription {
  id: string
  createdAt: string
  symptoms: string
  diagnosis: string
  medicines: {
    id: string
    medicineName: string
    dosage: string
    frequency: string
    duration: string
    instructions: string
  }[]
  visit: {
    id: string
    visitDate: string
    doctor: { name: string }
  }
}

interface VitalRecord {
  id: string
  recordedAt: string
  weight: number | null
  height: number | null
  bloodPressureSystolic: number | null
  bloodPressureDiastolic: number | null
  pulse: number | null
  temperature: number | null
  spo2: number | null
  respiratoryRate: number | null
}

interface Bill {
  id: string
  billNumber: string
  totalAmount: number
  paidAmount: number
  status: string
  createdAt: string
  items: { id: string; description: string; amount: number }[]
}

interface Appointment {
  id: string
  appointmentTime: string
  status: string
  doctor: { name: string }
  notes: string
}

/* ---------- Component ---------- */

interface PatientDetailPageProps {
  patientId: string | undefined
}

export function PatientDetailPage({ patientId }: PatientDetailPageProps) {
  const navigate = useAppStore((s) => s.navigate)
  const goBack = useAppStore((s) => s.goBack)
  const refreshKey = useAppStore((s) => s.refreshKey)

  const { data: patient, isLoading, isError } = useQuery<PatientDetail>({
    queryKey: ["patient-detail", patientId, refreshKey],
    queryFn: () =>
      fetch(`/api/patients/${patientId}`).then((r) => {
        if (!r.ok) throw new Error("Patient not found")
        return r.json()
      }),
    enabled: !!patientId,
  })

  if (!patientId) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-muted-foreground">No patient ID provided.</p>
        <Button variant="outline" className="mt-4" onClick={goBack}>
          <ArrowLeft className="w-4 h-4" />
          Go Back
        </Button>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !patient) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-muted-foreground">Patient not found.</p>
        <Button variant="outline" className="mt-4" onClick={goBack}>
          <ArrowLeft className="w-4 h-4" />
          Go Back
        </Button>
      </div>
    )
  }

  const initials = patient.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="space-y-6">
      {/* Back + Edit */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={goBack}>
          <ArrowLeft className="w-4 h-4" />
          Back to Patient List
        </Button>
        <Button variant="outline" size="sm">
          <Pencil className="w-4 h-4" />
          Edit
        </Button>
      </div>

      {/* Patient Info Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Avatar */}
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary text-xl font-bold shrink-0">
              {initials}
            </div>

            {/* Details Grid */}
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-3">
              <InfoRow icon={Hash} label="UHID" value={patient.uhid} mono />
              <InfoRow icon={User} label="Name" value={patient.name} />
              <InfoRow
                icon={Calendar}
                label="Age / Gender"
                value={
                  patient.age != null
                    ? `${patient.age}y / ${patient.gender}`
                    : patient.gender
                }
              />
              <InfoRow icon={Phone} label="Mobile" value={patient.mobileNumber} />
              <InfoRow icon={Droplets} label="Blood Group" value={patient.bloodGroup || "—"} />
              <InfoRow
                icon={Calendar}
                label="Date of Birth"
                value={
                  patient.dateOfBirth
                    ? format(new Date(patient.dateOfBirth), "dd/MM/yyyy")
                    : "—"
                }
              />
              <InfoRow icon={MapPin} label="Address" value={patient.address || "—"} />
              {patient.emergencyContactName && (
                <InfoRow
                  icon={Phone}
                  label="Emergency Contact"
                  value={`${patient.emergencyContactName} — ${patient.emergencyContactNumber || "—"}`}
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="visits" className="space-y-4">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="visits">
            <FileText className="w-4 h-4 mr-1" />
            Visits
            {patient.opdVisits.length > 0 && (
              <Badge variant="secondary" className="ml-1.5 text-xs px-1.5">
                {patient.opdVisits.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="prescriptions">
            <Pill className="w-4 h-4 mr-1" />
            Prescriptions
          </TabsTrigger>
          <TabsTrigger value="vitals">
            <HeartPulse className="w-4 h-4 mr-1" />
            Vitals
          </TabsTrigger>
          <TabsTrigger value="bills">
            <Receipt className="w-4 h-4 mr-1" />
            Bills
          </TabsTrigger>
          <TabsTrigger value="appointments">
            <CalendarDays className="w-4 h-4 mr-1" />
            Appointments
          </TabsTrigger>
        </TabsList>

        {/* Visits Tab */}
        <TabsContent value="visits">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">OPD Visits</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {patient.opdVisits.length > 0 ? (
                <ScrollArea className="max-h-96">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Doctor</TableHead>
                        <TableHead className="hidden sm:table-cell">Diagnosis</TableHead>
                        <TableHead className="hidden md:table-cell">Token</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {patient.opdVisits.map((visit) => (
                        <TableRow
                          key={visit.id}
                          className="cursor-pointer"
                          onClick={() => {
                            const hasPrescription =
                              visit.prescriptions && visit.prescriptions.length > 0
                            if (hasPrescription) {
                              // Switch to prescriptions tab
                              const tabsList = document.querySelector('[role="tablist"]')
                              const prescriptionTab = tabsList?.querySelector('[value="prescriptions"]') as HTMLElement
                              prescriptionTab?.click()
                            }
                          }}
                        >
                          <TableCell className="font-medium">
                            {visit.visitDate
                              ? format(new Date(visit.visitDate), "dd MMM yyyy")
                              : "—"}
                          </TableCell>
                          <TableCell>Dr. {visit.doctor.name}</TableCell>
                          <TableCell className="hidden sm:table-cell text-muted-foreground max-w-48 truncate">
                            {visit.diagnosis || "—"}
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <Badge variant="outline">{visit.tokenNumber}</Badge>
                          </TableCell>
                          <TableCell>
                            <VisitStatusBadge status={visit.status} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              ) : (
                <EmptyState message="No OPD visits recorded" />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Prescriptions Tab */}
        <TabsContent value="prescriptions">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Prescriptions</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {patient.prescriptions.length > 0 ? (
                <ScrollArea className="max-h-96">
                  <div className="divide-y">
                    {patient.prescriptions.map((rx) => (
                      <div key={rx.id} className="p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-3">
                          <div>
                            <p className="text-sm font-semibold">
                              {rx.visit.visitDate
                                ? format(new Date(rx.visit.visitDate), "dd MMM yyyy")
                                : ""}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Dr. {rx.visit.doctor.name}
                            </p>
                          </div>
                        </div>

                        {(rx.symptoms || rx.diagnosis) && (
                          <div className="flex flex-wrap gap-4 text-sm mb-3">
                            {rx.symptoms && (
                              <div>
                                <span className="text-muted-foreground">Symptoms: </span>
                                <span>{rx.symptoms}</span>
                              </div>
                            )}
                            {rx.diagnosis && (
                              <div>
                                <span className="text-muted-foreground">Diagnosis: </span>
                                <span>{rx.diagnosis}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {rx.medicines && rx.medicines.length > 0 && (
                          <div className="border rounded-lg overflow-hidden">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Medicine</TableHead>
                                  <TableHead className="hidden sm:table-cell">Dosage</TableHead>
                                  <TableHead className="hidden md:table-cell">Frequency</TableHead>
                                  <TableHead className="hidden md:table-cell">Duration</TableHead>
                                  <TableHead className="hidden lg:table-cell">Instructions</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {rx.medicines.map((med) => (
                                  <TableRow key={med.id}>
                                    <TableCell className="font-medium">
                                      {med.medicineName}
                                    </TableCell>
                                    <TableCell className="hidden sm:table-cell">
                                      {med.dosage || "—"}
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell">
                                      {med.frequency || "—"}
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell">
                                      {med.duration || "—"}
                                    </TableCell>
                                    <TableCell className="hidden lg:table-cell text-muted-foreground">
                                      {med.instructions || "—"}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <EmptyState message="No prescriptions recorded" />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Vitals Tab */}
        <TabsContent value="vitals">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Vital Signs History</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {patient.vitals && patient.vitals.length > 0 ? (
                <ScrollArea className="max-h-96">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date / Time</TableHead>
                        <TableHead>BP</TableHead>
                        <TableHead>Pulse</TableHead>
                        <TableHead>Temp</TableHead>
                        <TableHead className="hidden sm:table-cell">SpO2</TableHead>
                        <TableHead className="hidden md:table-cell">Weight</TableHead>
                        <TableHead className="hidden lg:table-cell">Height</TableHead>
                        <TableHead className="hidden lg:table-cell">RR</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {patient.vitals.map((v) => (
                        <TableRow key={v.id}>
                          <TableCell className="font-medium">
                            {v.recordedAt
                              ? format(new Date(v.recordedAt), "dd MMM, hh:mm a")
                              : "—"}
                          </TableCell>
                          <TableCell>
                            {v.bloodPressureSystolic != null && v.bloodPressureDiastolic != null
                              ? `${v.bloodPressureSystolic}/${v.bloodPressureDiastolic}`
                              : "—"}
                          </TableCell>
                          <TableCell>
                            {v.pulse != null ? `${v.pulse} bpm` : "—"}
                          </TableCell>
                          <TableCell>
                            {v.temperature != null ? `${v.temperature}°F` : "—"}
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            {v.spo2 != null ? `${v.spo2}%` : "—"}
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            {v.weight != null ? `${v.weight} kg` : "—"}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            {v.height != null ? `${v.height} cm` : "—"}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            {v.respiratoryRate != null ? `${v.respiratoryRate}/min` : "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              ) : (
                <EmptyState message="No vital signs recorded" />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bills Tab */}
        <TabsContent value="bills">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Bills</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {patient.bills && patient.bills.length > 0 ? (
                <ScrollArea className="max-h-96">
                  <div className="divide-y">
                    {patient.bills.map((bill) => (
                      <div key={bill.id} className="p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-medium">
                              {bill.billNumber}
                            </span>
                            <BillStatusBadge status={bill.status} />
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">
                              ₹{Number(bill.totalAmount).toLocaleString("en-IN")}
                            </p>
                            {bill.status === "partial" && (
                              <p className="text-xs text-muted-foreground">
                                Paid: ₹{Number(bill.paidAmount).toLocaleString("en-IN")}
                              </p>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {bill.createdAt
                            ? format(new Date(bill.createdAt), "dd MMM yyyy, hh:mm a")
                            : ""}
                        </p>
                        {bill.items && bill.items.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {bill.items.map((item) => (
                              <div
                                key={item.id}
                                className="flex justify-between text-sm"
                              >
                                <span className="text-muted-foreground">
                                  {item.description}
                                </span>
                                <span>
                                  ₹{Number(item.amount).toLocaleString("en-IN")}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <EmptyState message="No bills generated" />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Appointments Tab */}
        <TabsContent value="appointments">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Appointments</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {patient.appointments && patient.appointments.length > 0 ? (
                <ScrollArea className="max-h-96">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date / Time</TableHead>
                        <TableHead>Doctor</TableHead>
                        <TableHead className="hidden sm:table-cell">Notes</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {patient.appointments.map((appt) => (
                        <TableRow key={appt.id}>
                          <TableCell className="font-medium">
                            {appt.appointmentTime
                              ? format(
                                  new Date(appt.appointmentTime),
                                  "dd MMM yyyy, hh:mm a"
                                )
                              : "—"}
                          </TableCell>
                          <TableCell>Dr. {appt.doctor.name}</TableCell>
                          <TableCell className="hidden sm:table-cell text-muted-foreground max-w-48 truncate">
                            {appt.notes || "—"}
                          </TableCell>
                          <TableCell>
                            <AppointmentStatusBadge status={appt.status} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              ) : (
                <EmptyState message="No appointments scheduled" />
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

/* ---------- Sub-components ---------- */

function InfoRow({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`text-sm ${mono ? "font-mono" : "font-medium"} break-words`}>
          {value || "—"}
        </p>
      </div>
    </div>
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-12 text-center">
      <p className="text-muted-foreground">{message}</p>
    </div>
  )
}

function VisitStatusBadge({ status }: { status: string }) {
  const variant =
    status === "completed"
      ? "default"
      : status === "in_progress"
        ? "secondary"
        : status === "cancelled"
          ? "destructive"
          : "outline"
  return (
    <Badge variant={variant} className="capitalize text-xs">
      {(status || "").replace(/_/g, " ")}
    </Badge>
  )
}

function BillStatusBadge({ status }: { status: string }) {
  const variant =
    status === "paid"
      ? "default"
      : status === "pending"
        ? "destructive"
        : "secondary"
  return (
    <Badge variant={variant} className="capitalize text-xs">
      {status}
    </Badge>
  )
}

function AppointmentStatusBadge({ status }: { status: string }) {
  const variant =
    status === "completed"
      ? "default"
      : status === "cancelled"
        ? "destructive"
        : status === "in_progress"
          ? "secondary"
          : "outline"
  return (
    <Badge variant={variant} className="capitalize text-xs">
      {(status || "").replace(/_/g, " ")}
    </Badge>
  )
}