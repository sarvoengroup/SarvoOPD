"use client"

import { useState, useCallback } from "react"
import { format } from "date-fns"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  CalendarDays, Plus, Search, Clock, User, Stethoscope,
  CheckCircle2, XCircle, ArrowRightLeft, Loader2,
} from "lucide-react"

import { useAppStore } from "@/lib/store"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"

// Types
interface Patient {
  id: string
  name: string
  uhid: string
  mobileNumber?: string
  age?: number
  gender?: string
}

interface Doctor {
  id: string
  name: string
  qualification?: string
  department?: { name: string }
}

interface Appointment {
  id: string
  patientId: string
  doctorId: string
  appointmentDate: string
  appointmentTime: string
  notes?: string
  status: string
  opdVisitId?: string
  createdAt: string
  patient: Patient
  doctor: Doctor
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  scheduled: { label: "Scheduled", className: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300" },
  arrived: { label: "Arrived", className: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" },
  completed: { label: "Completed", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400" },
  cancelled: { label: "Cancelled", className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" },
  converted: { label: "Converted", className: "bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-400" },
}

export function AppointmentsPage() {
  const queryClient = useQueryClient()
  const { refreshKey } = useAppStore()

  // Date state
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [datePickerOpen, setDatePickerOpen] = useState(false)

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false)

  // Form state
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<Patient[]>([])
  const [searching, setSearching] = useState(false)
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [selectedDoctorId, setSelectedDoctorId] = useState("")
  const [appointmentDate, setAppointmentDate] = useState<Date>(new Date())
  const [appointmentTime, setAppointmentTime] = useState("10:00")
  const [notes, setNotes] = useState("")
  const [datePickerDialogOpen, setDatePickerDialogOpen] = useState(false)

  // Fetch appointments
  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ["appointments", format(selectedDate, "yyyy-MM-dd"), refreshKey],
    queryFn: async () => {
      const dateStr = format(selectedDate, "yyyy-MM-dd")
      const res = await fetch(`/api/appointments?date=${dateStr}`)
      if (!res.ok) throw new Error("Failed to fetch appointments")
      return res.json() as Promise<Appointment[]>
    },
  })

  // Fetch doctors
  const { data: doctors = [] } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => {
      const res = await fetch("/api/doctors")
      if (!res.ok) throw new Error("Failed to fetch doctors")
      return res.json() as Promise<Doctor[]>
    },
  })

  // Search patients
  const searchPatients = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSearchResults([])
      return
    }
    setSearching(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
      if (res.ok) {
        const data = await res.json()
        setSearchResults(data)
      }
    } catch {
      // silent fail
    } finally {
      setSearching(false)
    }
  }, [])

  // Create appointment mutation
  const createMutation = useMutation({
    mutationFn: async (data: {
      patientId: string
      doctorId: string
      appointmentDate: string
      appointmentTime: string
      notes?: string
    }) => {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Failed to create appointment")
      }
      return res.json()
    },
    onSuccess: () => {
      toast.success("Appointment booked successfully")
      queryClient.invalidateQueries({ queryKey: ["appointments"] })
      closeDialog()
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  // Update appointment mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, unknown> }) => {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error("Failed to update appointment")
      return res.json()
    },
    onSuccess: () => {
      toast.success("Appointment updated")
      queryClient.invalidateQueries({ queryKey: ["appointments"] })
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  // Convert to OPD visit
  const convertMutation = useMutation({
    mutationFn: async (appointment: Appointment) => {
      const res = await fetch("/api/opd-visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: appointment.patientId,
          doctorId: appointment.doctorId,
          chiefComplaint: appointment.notes || "From appointment",
        }),
      })
      if (!res.ok) throw new Error("Failed to create OPD visit")
      const visit = await res.json()
      // Mark appointment as converted
      await fetch(`/api/appointments/${appointment.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "converted", opdVisitId: visit.id }),
      })
      return visit
    },
    onSuccess: () => {
      toast.success("Appointment converted to OPD visit")
      queryClient.invalidateQueries({ queryKey: ["appointments"] })
      queryClient.invalidateQueries({ queryKey: ["opd-visits"] })
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const closeDialog = () => {
    setDialogOpen(false)
    setSearchQuery("")
    setSearchResults([])
    setSelectedPatient(null)
    setSelectedDoctorId("")
    setAppointmentDate(new Date())
    setAppointmentTime("10:00")
    setNotes("")
  }

  const handleBookAppointment = () => {
    if (!selectedPatient) {
      toast.error("Please select a patient")
      return
    }
    if (!selectedDoctorId) {
      toast.error("Please select a doctor")
      return
    }
    createMutation.mutate({
      patientId: selectedPatient.id,
      doctorId: selectedDoctorId,
      appointmentDate: format(appointmentDate, "yyyy-MM-dd"),
      appointmentTime,
      notes: notes || undefined,
    })
  }

  const todayAppointments = appointments.filter(
    (a) => format(new Date(a.appointmentDate), "yyyy-MM-dd") === format(selectedDate, "yyyy-MM-dd")
  )

  const scheduledCount = todayAppointments.filter((a) => a.status === "scheduled").length
  const arrivedCount = todayAppointments.filter((a) => a.status === "arrived").length
  const completedCount = todayAppointments.filter((a) => a.status === "completed").length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="gap-2 w-[200px] justify-start font-normal">
                <CalendarDays className="h-4 w-4" />
                {format(selectedDate, "PPP")}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => {
                  if (date) {
                    setSelectedDate(date)
                    setDatePickerOpen(false)
                  }
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedDate(new Date())}
          >
            Today
          </Button>
        </div>
        <Button
          className="gap-2"
          onClick={() => setDialogOpen(true)}
        >
          <Plus className="h-4 w-4" />
          Book Appointment
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total</p>
            <p className="text-2xl font-bold">{todayAppointments.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Scheduled</p>
            <p className="text-2xl font-bold text-neutral-600">{scheduledCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Arrived</p>
            <p className="text-2xl font-bold text-yellow-600">{arrivedCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Completed</p>
            <p className="text-2xl font-bold text-emerald-600">{completedCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Appointments Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Appointments for {format(selectedDate, "PPP")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : todayAppointments.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CalendarDays className="h-12 w-12 mx-auto mb-3 opacity-40" />
              <p className="text-sm">No appointments scheduled for this date</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px]">Time</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead className="hidden md:table-cell">UHID</TableHead>
                    <TableHead>Doctor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden lg:table-cell">Notes</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {todayAppointments.map((appt) => {
                    const statusConfig = STATUS_CONFIG[appt.status] || STATUS_CONFIG.scheduled
                    return (
                      <TableRow key={appt.id}>
                        <TableCell className="font-mono text-sm">
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                            {appt.appointmentTime}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          {appt.patient.name}
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                          {appt.patient.uhid}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <Stethoscope className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="text-sm">Dr. {appt.doctor.name}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={cn("font-medium", statusConfig.className)}
                          >
                            {statusConfig.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell max-w-[200px] truncate text-sm text-muted-foreground">
                          {appt.notes || "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {appt.status === "scheduled" && (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="gap-1 text-xs h-8"
                                  onClick={() =>
                                    updateMutation.mutate({
                                      id: appt.id,
                                      data: { status: "arrived" },
                                    })
                                  }
                                  disabled={updateMutation.isPending}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                  <span className="hidden sm:inline">Arrived</span>
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="gap-1 text-xs h-8"
                                  onClick={() =>
                                    updateMutation.mutate({
                                      id: appt.id,
                                      data: { status: "cancelled" },
                                    })
                                  }
                                  disabled={updateMutation.isPending}
                                >
                                  <XCircle className="h-3.5 w-3.5 text-red-500" />
                                  <span className="hidden sm:inline">Cancel</span>
                                </Button>
                              </>
                            )}
                            {(appt.status === "scheduled" || appt.status === "arrived") && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="gap-1 text-xs h-8"
                                onClick={() => convertMutation.mutate(appt)}
                                disabled={convertMutation.isPending}
                              >
                                {convertMutation.isPending ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <ArrowRightLeft className="h-3.5 w-3.5 text-sky-600" />
                                )}
                                <span className="hidden sm:inline">Convert</span>
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Book Appointment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Book New Appointment</DialogTitle>
            <DialogDescription>
              Search for a patient and assign a doctor for the appointment.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Patient Search */}
            <div className="space-y-2">
              <Label>Patient</Label>
              {selectedPatient ? (
                <div className="flex items-center gap-3 p-3 border rounded-lg bg-muted/50">
                  <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary/10 text-primary shrink-0">
                    <User className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{selectedPatient.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {selectedPatient.uhid} {selectedPatient.mobileNumber ? `• ${selectedPatient.mobileNumber}` : ""}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedPatient(null)
                      setSearchQuery("")
                    }}
                  >
                    Change
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, UHID, or mobile..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      searchPatients(e.target.value)
                    }}
                    className="pl-9"
                  />
                  {searching && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                  )}
                  {searchResults.length > 0 && (
                    <div className="absolute z-50 top-full mt-1 w-full border rounded-lg bg-background shadow-lg max-h-48 overflow-y-auto">
                      {searchResults.map((patient) => (
                        <button
                          key={patient.id}
                          className="w-full px-3 py-2.5 text-left hover:bg-accent flex items-center gap-3 transition-colors"
                          onClick={() => {
                            setSelectedPatient(patient)
                            setSearchResults([])
                            setSearchQuery("")
                          }}
                        >
                          <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary shrink-0">
                            <User className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{patient.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {patient.uhid} • {patient.age ? `${patient.age}y, ` : ""}{patient.gender}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Doctor Select */}
            <div className="space-y-2">
              <Label>Doctor</Label>
              <Select value={selectedDoctorId} onValueChange={setSelectedDoctorId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a doctor" />
                </SelectTrigger>
                <SelectContent>
                  {doctors.map((doc) => (
                    <SelectItem key={doc.id} value={doc.id}>
                      <div className="flex items-center gap-2">
                        <span>Dr. {doc.name}</span>
                        {doc.department && (
                          <span className="text-xs text-muted-foreground">
                            ({doc.department.name})
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Date */}
            <div className="space-y-2">
              <Label>Date</Label>
              <Popover open={datePickerDialogOpen} onOpenChange={setDatePickerDialogOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start font-normal gap-2">
                    <CalendarDays className="h-4 w-4" />
                    {format(appointmentDate, "PPP")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={appointmentDate}
                    onSelect={(date) => {
                      if (date) {
                        setAppointmentDate(date)
                        setDatePickerDialogOpen(false)
                      }
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Time */}
            <div className="space-y-2">
              <Label>Time</Label>
              <Input
                type="time"
                value={appointmentTime}
                onChange={(e) => setAppointmentTime(e.target.value)}
              />
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label>Notes (Optional)</Label>
              <Textarea
                placeholder="Any special notes for the appointment..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button
              onClick={handleBookAppointment}
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Booking...
                </>
              ) : (
                "Book Appointment"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}