"use client"

import { useState, useMemo, useCallback } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { format } from "date-fns"
import {
  Plus, CalendarDays, Loader2, Search, ClipboardList, UserPlus,
  Clock, PlayCircle, CheckCircle2,
} from "lucide-react"
import { useAppStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardContent } from "@/components/ui/card"

interface Department {
  id: string
  name: string
}

interface Doctor {
  id: string
  name: string
  departmentId: string | null
  department: Department | null
  consultationFee: number
}

interface Patient {
  id: string
  uhid: string
  name: string
  mobileNumber: string | null
  gender: string
  age: number | null
}

interface OPDVisit {
  id: string
  opdNumber: string
  tokenNumber: number | null
  status: string
  chiefComplaint: string | null
  visitDate: string
  consultationFee: number
  patient: Patient
  doctor: Doctor
  department: Department | null
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  waiting: {
    label: "Waiting",
    className: "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800",
  },
  in_consultation: {
    label: "In Consultation",
    className: "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/30 dark:text-sky-300 dark:border-sky-800",
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800",
  },
}

export function OPDVisitsPage() {
  const queryClient = useQueryClient()
  const triggerRefresh = useAppStore((s) => s.triggerRefresh)

  // Filters
  const today = new Date()
  const [selectedDate, setSelectedDate] = useState<Date>(today)
  const [doctorFilter, setDoctorFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [calendarOpen, setCalendarOpen] = useState(false)

  // Build query params
  const queryParams = useMemo(() => {
    const params = new URLSearchParams()
    params.set("date", format(selectedDate, "yyyy-MM-dd"))
    if (statusFilter !== "all") params.set("status", statusFilter)
    if (doctorFilter !== "all") params.set("doctorId", doctorFilter)
    return params.toString()
  }, [selectedDate, statusFilter, doctorFilter])

  // Fetch visits
  const { data: visits, isLoading } = useQuery<OPDVisit[]>({
    queryKey: ["opd-visits", queryParams],
    queryFn: async () => {
      const res = await fetch(`/api/opd-visits?${queryParams}`)
      if (!res.ok) throw new Error("Failed to fetch")
      return res.json()
    },
  })

  // Fetch doctors for filters and form
  const { data: doctors } = useQuery<Doctor[]>({
    queryKey: ["doctors-active"],
    queryFn: async () => {
      const res = await fetch("/api/doctors")
      if (!res.ok) throw new Error("Failed to fetch")
      return res.json()
    },
  })

  // Create visit mutation
  const createMutation = useMutation({
    mutationFn: async (data: {
      patientId: string
      doctorId: string
      departmentId: string
      chiefComplaint: string
      consultationFee: number
    }) => {
      const res = await fetch("/api/opd-visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.error || "Failed to create visit")
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["opd-visits"] })
      queryClient.invalidateQueries({ queryKey: ["tokens"] })
      triggerRefresh()
      toast.success("OPD visit created successfully")
      closeCreateDialog()
    },
    onError: (err) => toast.error(err.message),
  })

  // Update visit mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await fetch(`/api/opd-visits/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) throw new Error("Failed to update")
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["opd-visits"] })
      queryClient.invalidateQueries({ queryKey: ["tokens"] })
      triggerRefresh()
    },
    onError: () => toast.error("Failed to update visit"),
  })

  // Create dialog state
  const [createOpen, setCreateOpen] = useState(false)
  const [patientSearch, setPatientSearch] = useState("")
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [formDoctorId, setFormDoctorId] = useState("")
  const [formComplaint, setFormComplaint] = useState("")
  const [showQuickRegister, setShowQuickRegister] = useState(false)
  const [quickRegName, setQuickRegName] = useState("")
  const [quickRegMobile, setQuickRegMobile] = useState("")
  const [quickRegGender, setQuickRegGender] = useState("male")
  const [quickRegAge, setQuickRegAge] = useState("")
  const [quickRegistering, setQuickRegistering] = useState(false)
  const [searching, setSearching] = useState(false)

  // Patient search results
  const [searchResults, setSearchResults] = useState<Patient[]>([])

  const searchPatients = useCallback(async (q: string) => {
    if (q.length < 1) {
      setSearchResults([])
      return
    }
    setSearching(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
      if (res.ok) {
        const data = await res.json()
        setSearchResults(data)
      }
    } catch {
      // silent
    } finally {
      setSearching(false)
    }
  }, [])

  // Debounced search
  useState(() => {
    const timer = setTimeout(() => {
      searchPatients(patientSearch)
    }, 300)
    return () => clearTimeout(timer)
  })

  const selectedDoctor = doctors?.find((d) => d.id === formDoctorId)
  const autoDeptId = selectedDoctor?.departmentId || ""

  const closeCreateDialog = () => {
    setCreateOpen(false)
    setSelectedPatient(null)
    setPatientSearch("")
    setFormDoctorId("")
    setFormComplaint("")
    setSearchResults([])
    setShowQuickRegister(false)
  }

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPatient) {
      toast.error("Please select a patient")
      return
    }
    if (!formDoctorId) {
      toast.error("Please select a doctor")
      return
    }
    createMutation.mutate({
      patientId: selectedPatient.id,
      doctorId: formDoctorId,
      departmentId: autoDeptId,
      chiefComplaint: formComplaint,
      consultationFee: selectedDoctor?.consultationFee || 0,
    })
  }

  const handleQuickRegister = async () => {
    if (!quickRegName.trim()) {
      toast.error("Patient name is required")
      return
    }
    setQuickRegistering(true)
    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: quickRegName.trim(),
          mobileNumber: quickRegMobile.trim() || null,
          gender: quickRegGender,
          age: parseInt(quickRegAge) || null,
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        if (res.status === 409) {
          toast.error("A patient with this mobile number already exists")
        } else {
          throw new Error(data.error || "Registration failed")
        }
        return
      }
      const patient = await res.json()
      setSelectedPatient(patient)
      setShowQuickRegister(false)
      toast.success("Patient registered successfully")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed")
    } finally {
      setQuickRegistering(false)
    }
  }

  const handleStartConsultation = (visit: OPDVisit) => {
    updateMutation.mutate(
      { id: visit.id, status: "in_consultation" },
      {
        onSuccess: () => toast.success("Consultation started"),
      }
    )
  }

  const handleComplete = (visit: OPDVisit) => {
    updateMutation.mutate(
      { id: visit.id, status: "completed" },
      {
        onSuccess: () => toast.success("Visit marked as completed"),
      }
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">OPD Visits</h1>
          <p className="text-muted-foreground text-sm">Manage outpatient department visits</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Create OPD Visit
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Date Picker */}
        <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-full sm:w-auto justify-start text-left font-normal">
              <CalendarDays className="mr-2 h-4 w-4" />
              {format(selectedDate, "dd MMM yyyy")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(d) => {
                if (d) {
                  setSelectedDate(d)
                  setCalendarOpen(false)
                }
              }}
            />
          </PopoverContent>
        </Popover>

        {/* Doctor Filter */}
        <Select value={doctorFilter} onValueChange={setDoctorFilter}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="All Doctors" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Doctors</SelectItem>
            {doctors?.map((doc) => (
              <SelectItem key={doc.id} value={doc.id}>
                {doc.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Status Filter */}
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="waiting">Waiting</SelectItem>
            <SelectItem value="in_consultation">In Consultation</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Visits Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : !visits?.length ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <ClipboardList className="h-12 w-12 mb-3 opacity-40" />
              <p className="text-sm">No visits found for this date</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[70px]">Token</TableHead>
                    <TableHead className="hidden sm:table-cell">OPD #</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead className="hidden md:table-cell">Doctor</TableHead>
                    <TableHead className="hidden lg:table-cell">Department</TableHead>
                    <TableHead className="hidden lg:table-cell">Complaint</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden sm:table-cell">Time</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visits.map((visit) => (
                    <TableRow key={visit.id}>
                      <TableCell className="font-mono font-semibold">
                        {visit.tokenNumber || "—"}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                        {visit.opdNumber}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{visit.patient.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {visit.patient.uhid}
                            {visit.patient.mobileNumber && ` · ${visit.patient.mobileNumber}`}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {visit.doctor.name}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {visit.department?.name || "—"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell max-w-[200px] truncate">
                        {visit.chiefComplaint || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={STATUS_CONFIG[visit.status]?.className || ""}
                        >
                          {STATUS_CONFIG[visit.status]?.label || visit.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                        {format(new Date(visit.visitDate), "HH:mm")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {visit.status === "waiting" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() => handleStartConsultation(visit)}
                              disabled={updateMutation.isPending}
                            >
                              <PlayCircle className="h-3.5 w-3.5 mr-1" />
                              Start
                            </Button>
                          )}
                          {visit.status === "in_consultation" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() => handleComplete(visit)}
                              disabled={updateMutation.isPending}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                              Complete
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create OPD Visit Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Create OPD Visit</DialogTitle>
            <DialogDescription>Register a new OPD visit for a patient</DialogDescription>
          </DialogHeader>

          {showQuickRegister ? (
            /* Quick Register Form */
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleQuickRegister()
              }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label>Patient Name *</Label>
                <Input
                  placeholder="Full name"
                  value={quickRegName}
                  onChange={(e) => setQuickRegName(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Mobile</Label>
                  <Input
                    placeholder="+91 98765 43210"
                    value={quickRegMobile}
                    onChange={(e) => setQuickRegMobile(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Age</Label>
                  <Input
                    type="number"
                    placeholder="Age"
                    value={quickRegAge}
                    onChange={(e) => setQuickRegAge(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Gender</Label>
                <Select value={quickRegGender} onValueChange={setQuickRegGender}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowQuickRegister(false)}
                >
                  Back
                </Button>
                <Button type="submit" disabled={quickRegistering}>
                  {quickRegistering && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Register
                </Button>
              </DialogFooter>
            </form>
          ) : (
            /* Main Create Form */
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Patient Search */}
              <div className="space-y-2">
                <Label>Search Patient *</Label>
                {selectedPatient ? (
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <p className="font-medium text-sm">{selectedPatient.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {selectedPatient.uhid}
                        {selectedPatient.mobileNumber && ` · ${selectedPatient.mobileNumber}`}
                        {selectedPatient.age && ` · ${selectedPatient.age}y`}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedPatient(null)
                        setPatientSearch("")
                        setSearchResults([])
                      }}
                    >
                      Change
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search by name, UHID, or mobile..."
                        className="pl-9"
                        value={patientSearch}
                        onChange={(e) => {
                          setPatientSearch(e.target.value)
                          searchPatients(e.target.value)
                        }}
                      />
                      {searching && (
                        <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                      )}
                    </div>
                    {searchResults.length > 0 && !selectedPatient && (
                      <ScrollArea className="max-h-40 border rounded-lg">
                        <div className="p-1">
                          {searchResults.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              className="w-full text-left px-3 py-2 text-sm rounded-md hover:bg-accent transition-colors"
                              onClick={() => {
                                setSelectedPatient(p)
                                setPatientSearch("")
                                setSearchResults([])
                              }}
                            >
                              <div className="flex items-center justify-between">
                                <div>
                                  <span className="font-medium">{p.name}</span>
                                  <span className="text-muted-foreground ml-2">{p.uhid}</span>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  {p.mobileNumber || "—"}
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                    {patientSearch.length >= 1 && searchResults.length === 0 && !searching && (
                      <div className="text-sm text-muted-foreground py-2">
                        No patients found.
                        <button
                          type="button"
                          className="ml-1 text-primary underline hover:no-underline"
                          onClick={() => {
                            setShowQuickRegister(true)
                            setQuickRegName(patientSearch)
                          }}
                        >
                          Quick register &quot;{patientSearch}&quot;
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Doctor Select */}
              <div className="space-y-2">
                <Label>Doctor *</Label>
                <Select value={formDoctorId} onValueChange={setFormDoctorId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select doctor" />
                  </SelectTrigger>
                  <SelectContent>
                    {doctors?.map((doc) => (
                      <SelectItem key={doc.id} value={doc.id}>
                        <div className="flex items-center gap-2">
                          <span>{doc.name}</span>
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

              {/* Auto-filled Department */}
              {selectedDoctor?.department && (
                <div className="space-y-2">
                  <Label>Department</Label>
                  <Input
                    value={selectedDoctor.department.name}
                    disabled
                    className="bg-muted"
                  />
                </div>
              )}

              {/* Chief Complaint */}
              <div className="space-y-2">
                <Label htmlFor="complaint">Chief Complaint</Label>
                <Textarea
                  id="complaint"
                  placeholder="Describe the patient's chief complaint..."
                  value={formComplaint}
                  onChange={(e) => setFormComplaint(e.target.value)}
                  rows={3}
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeCreateDialog}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Create Visit
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}