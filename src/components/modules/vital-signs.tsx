"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { format } from "date-fns"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  HeartPulse, Search, User, ArrowLeft, Loader2, Save,
  Stethoscope, CalendarDays, Activity,
} from "lucide-react"

import { useAppStore } from "@/lib/store"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"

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
}

interface OPDVisit {
  id: string
  opdNumber: string
  patientId: string
  doctorId: string
  visitDate: string
  status: string
  patient: Patient
  doctor: Doctor
}

interface VitalSignRecord {
  id: string
  visitId: string
  height: number | null
  weight: number | null
  bmi: number | null
  bloodPressureSystolic: number | null
  bloodPressureDiastolic: number | null
  pulseRate: number | null
  temperature: number | null
  spo2: number | null
  bloodSugar: number | null
  createdAt: string
  visit: { id: string; opdNumber: string; visitDate: string; doctor: Doctor }
}

interface VitalForm {
  height: string
  weight: string
  bmi: string
  bloodPressureSystolic: string
  bloodPressureDiastolic: string
  pulseRate: string
  temperature: string
  spo2: string
  bloodSugar: string
}

const emptyForm: VitalForm = {
  height: "",
  weight: "",
  bmi: "",
  bloodPressureSystolic: "",
  bloodPressureDiastolic: "",
  pulseRate: "",
  temperature: "",
  spo2: "",
  bloodSugar: "",
}

export function VitalSignsPage() {
  const queryClient = useQueryClient()
  const { refreshKey } = useAppStore()

  // Step 1: Patient & Visit Selection
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [selectedVisit, setSelectedVisit] = useState<OPDVisit | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<Patient[]>([])
  const [searching, setSearching] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  // Step 2: Form
  const [form, setForm] = useState<VitalForm>(emptyForm)

  // Close search dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchResults([])
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  // Auto-calculate BMI
  useEffect(() => {
    const h = parseFloat(form.height)
    const w = parseFloat(form.weight)
    if (h > 0 && w > 0) {
      const heightM = h / 100
      const bmi = Math.round((w / (heightM * heightM)) * 100) / 100
      setForm((prev) => ({ ...prev, bmi: bmi.toString() }))
    } else {
      setForm((prev) => ({ ...prev, bmi: "" }))
    }
  }, [form.height, form.weight])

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
      // silent
    } finally {
      setSearching(false)
    }
  }, [])

  // Fetch today's visits for patient selection
  const todayStr = format(new Date(), "yyyy-MM-dd")
  const { data: allVisits = [], isLoading: visitsLoading } = useQuery({
    queryKey: ["opd-visits", todayStr, refreshKey],
    queryFn: async () => {
      const res = await fetch(`/api/opd-visits?date=${todayStr}`)
      if (!res.ok) throw new Error("Failed to fetch visits")
      return res.json() as Promise<OPDVisit[]>
    },
    enabled: !!selectedPatient,
  })

  const patientVisits = selectedPatient
    ? allVisits.filter((v) => v.patientId === selectedPatient.id)
    : []

  // Fetch historical vitals for the patient
  const { data: historicalVitals = [], isLoading: vitalsLoading } = useQuery({
    queryKey: ["patient-vitals", selectedPatient?.id, refreshKey],
    queryFn: async () => {
      const res = await fetch(`/api/vital-signs?patientId=${selectedPatient!.id}`)
      if (!res.ok) throw new Error("Failed to fetch vital signs")
      return res.json() as Promise<VitalSignRecord[]>
    },
    enabled: !!selectedPatient && !!selectedVisit,
  })

  // Save vital signs mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!selectedVisit) throw new Error("No visit selected")

      const body = {
        visitId: selectedVisit.id,
        height: parseFloat(form.height) || null,
        weight: parseFloat(form.weight) || null,
        bmi: parseFloat(form.bmi) || null,
        bloodPressureSystolic: parseInt(form.bloodPressureSystolic) || null,
        bloodPressureDiastolic: parseInt(form.bloodPressureDiastolic) || null,
        pulseRate: parseInt(form.pulseRate) || null,
        temperature: parseFloat(form.temperature) || null,
        spo2: parseInt(form.spo2) || null,
        bloodSugar: parseFloat(form.bloodSugar) || null,
      }

      const res = await fetch("/api/vital-signs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Failed to save vital signs")
      }
      return res.json()
    },
    onSuccess: () => {
      toast.success("Vital signs saved successfully")
      queryClient.invalidateQueries({ queryKey: ["patient-vitals"] })
      setForm(emptyForm)
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const updateField = (field: keyof VitalForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSave = () => {
    // At least one vital sign should be filled
    const hasValue = Object.entries(form).some(
      ([key, val]) => key !== "bmi" && val.trim() !== ""
    )
    if (!hasValue) {
      toast.error("Please enter at least one vital sign measurement")
      return
    }
    saveMutation.mutate()
  }

  const handleBackToSelection = () => {
    setSelectedVisit(null)
    setForm(emptyForm)
  }

  const handleResetAll = () => {
    setSelectedPatient(null)
    setSelectedVisit(null)
    setSearchQuery("")
    setForm(emptyForm)
  }

  // ========== STEP 1: Patient & Visit Selection ==========
  if (!selectedVisit) {
    return (
      <div className="space-y-6 max-w-2xl">
        <div>
          <h2 className="text-lg font-semibold">Select Patient & Visit</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Search for a patient, then select their OPD visit to record vital signs.
          </p>
        </div>

        {/* Patient Search */}
        <div className="space-y-2" ref={searchRef}>
          <Label>Patient Search</Label>
          {selectedPatient ? (
            <div className="flex items-center gap-3 p-4 border rounded-lg bg-muted/50">
              <div className="flex items-center justify-center h-12 w-12 rounded-full bg-primary/10 text-primary shrink-0">
                <User className="h-6 w-6" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium">{selectedPatient.name}</p>
                <p className="text-sm text-muted-foreground">
                  {selectedPatient.uhid}
                  {selectedPatient.age ? ` • ${selectedPatient.age}y` : ""}
                  {selectedPatient.gender ? ` • ${selectedPatient.gender}` : ""}
                  {selectedPatient.mobileNumber ? ` • ${selectedPatient.mobileNumber}` : ""}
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
                placeholder="Search by name, UHID, or mobile number..."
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
                <div className="absolute z-50 top-full mt-1 w-full border rounded-lg bg-background shadow-lg max-h-60 overflow-y-auto">
                  {searchResults.map((patient) => (
                    <button
                      key={patient.id}
                      className="w-full px-4 py-3 text-left hover:bg-accent flex items-center gap-3 transition-colors border-b last:border-b-0"
                      onClick={() => {
                        setSelectedPatient(patient)
                        setSearchResults([])
                        setSearchQuery("")
                      }}
                    >
                      <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary/10 text-primary shrink-0">
                        <User className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{patient.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {patient.uhid}
                          {patient.age ? ` • ${patient.age}y` : ""}
                          {patient.gender ? ` • ${patient.gender}` : ""}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Visit Selection */}
        {selectedPatient && (
          <div className="space-y-3">
            <Label>Today&apos;s OPD Visits</Label>
            {visitsLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 2 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : patientVisits.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-muted-foreground">
                  <HeartPulse className="h-10 w-10 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No OPD visits found for this patient today.</p>
                  <p className="text-xs mt-1">Please create an OPD visit first from the OPD Visits module.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {patientVisits.map((visit) => (
                  <Card
                    key={visit.id}
                    className="cursor-pointer hover:border-primary/50 hover:shadow-sm transition-all"
                    onClick={() => setSelectedVisit(visit)}
                  >
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-primary/10 text-primary shrink-0">
                        <HeartPulse className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm">{visit.opdNumber}</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-0.5">
                          Dr. {visit.doctor.name}
                          {visit.doctor.qualification ? ` (${visit.doctor.qualification})` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {format(new Date(visit.visitDate), "h:mm a")}
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        Select
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  // ========== STEP 2: Vital Signs Form ==========
  return (
    <div className="space-y-6">
      {/* Back button */}
      <div className="print:hidden">
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 w-fit"
          onClick={handleBackToSelection}
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      </div>

      {/* Visit Info */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-muted-foreground text-xs">Patient</p>
                <p className="font-medium">{selectedVisit.patient.name}</p>
                <p className="text-xs text-muted-foreground">{selectedVisit.patient.uhid}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-muted-foreground text-xs">Doctor</p>
                <p className="font-medium">Dr. {selectedVisit.doctor.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-muted-foreground text-xs">Visit</p>
                <p className="font-medium">{selectedVisit.opdNumber}</p>
                <p className="text-xs text-muted-foreground">{format(new Date(selectedVisit.visitDate), "PPP")}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Vital Signs Form */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Record Vital Signs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Height */}
            <div className="space-y-1.5">
              <Label htmlFor="height">Height (cm)</Label>
              <Input
                id="height"
                type="number"
                placeholder="e.g., 170"
                value={form.height}
                onChange={(e) => updateField("height", e.target.value)}
                min={0}
                max={300}
              />
            </div>

            {/* Weight */}
            <div className="space-y-1.5">
              <Label htmlFor="weight">Weight (kg)</Label>
              <Input
                id="weight"
                type="number"
                placeholder="e.g., 70"
                value={form.weight}
                onChange={(e) => updateField("weight", e.target.value)}
                min={0}
                max={500}
              />
            </div>

            {/* BMI (auto-calculated) */}
            <div className="space-y-1.5">
              <Label htmlFor="bmi">BMI</Label>
              <Input
                id="bmi"
                value={form.bmi || "—"}
                readOnly
                className="bg-muted/50 cursor-not-allowed"
                placeholder="Auto-calculated"
              />
              {form.bmi && (
                <p className={getBmiColorClass(parseFloat(form.bmi))}>
                  {getBmiCategory(parseFloat(form.bmi))}
                </p>
              )}
            </div>

            <Separator className="sm:col-span-2 lg:col-span-3" />

            {/* Blood Pressure Systolic */}
            <div className="space-y-1.5">
              <Label htmlFor="bp-systolic">BP Systolic (mmHg)</Label>
              <Input
                id="bp-systolic"
                type="number"
                placeholder="e.g., 120"
                value={form.bloodPressureSystolic}
                onChange={(e) => updateField("bloodPressureSystolic", e.target.value)}
                min={0}
                max={300}
              />
            </div>

            {/* Blood Pressure Diastolic */}
            <div className="space-y-1.5">
              <Label htmlFor="bp-diastolic">BP Diastolic (mmHg)</Label>
              <Input
                id="bp-diastolic"
                type="number"
                placeholder="e.g., 80"
                value={form.bloodPressureDiastolic}
                onChange={(e) => updateField("bloodPressureDiastolic", e.target.value)}
                min={0}
                max={200}
              />
            </div>

            {/* Pulse Rate */}
            <div className="space-y-1.5">
              <Label htmlFor="pulse">Pulse Rate (bpm)</Label>
              <Input
                id="pulse"
                type="number"
                placeholder="e.g., 72"
                value={form.pulseRate}
                onChange={(e) => updateField("pulseRate", e.target.value)}
                min={0}
                max={300}
              />
            </div>

            {/* Temperature */}
            <div className="space-y-1.5">
              <Label htmlFor="temperature">Temperature (°C)</Label>
              <Input
                id="temperature"
                type="number"
                step="0.1"
                placeholder="e.g., 98.6"
                value={form.temperature}
                onChange={(e) => updateField("temperature", e.target.value)}
                min={0}
                max={50}
              />
            </div>

            {/* SPO2 */}
            <div className="space-y-1.5">
              <Label htmlFor="spo2">SpO2 (%)</Label>
              <Input
                id="spo2"
                type="number"
                placeholder="e.g., 98"
                value={form.spo2}
                onChange={(e) => updateField("spo2", e.target.value)}
                min={0}
                max={100}
              />
            </div>

            {/* Blood Sugar */}
            <div className="space-y-1.5">
              <Label htmlFor="blood-sugar">
                Blood Sugar (mg/dL){" "}
                <span className="text-muted-foreground font-normal">(Optional)</span>
              </Label>
              <Input
                id="blood-sugar"
                type="number"
                placeholder="e.g., 110"
                value={form.bloodSugar}
                onChange={(e) => updateField("bloodSugar", e.target.value)}
                min={0}
                max={600}
              />
            </div>
          </div>

          {/* Save Button */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <Button
              className="gap-2"
              onClick={handleSave}
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Vital Signs
                </>
              )}
            </Button>
            <Button
              variant="outline"
              className="gap-2 sm:ml-auto"
              onClick={handleResetAll}
            >
              New Record
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Historical Vitals Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Historical Vital Signs</CardTitle>
        </CardHeader>
        <CardContent>
          {vitalsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : historicalVitals.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <HeartPulse className="h-10 w-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No previous vital signs recorded for this patient.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Visit</TableHead>
                    <TableHead className="hidden sm:table-cell">Height</TableHead>
                    <TableHead className="hidden sm:table-cell">Weight</TableHead>
                    <TableHead>BMI</TableHead>
                    <TableHead>BP</TableHead>
                    <TableHead className="hidden md:table-cell">Pulse</TableHead>
                    <TableHead className="hidden md:table-cell">Temp</TableHead>
                    <TableHead className="hidden lg:table-cell">SpO2</TableHead>
                    <TableHead className="hidden lg:table-cell">Sugar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {historicalVitals.map((record) => (
                    <TableRow key={record.id}>
                      <TableCell className="text-sm whitespace-nowrap">
                        {format(new Date(record.createdAt), "dd MMM yyyy")}
                      </TableCell>
                      <TableCell className="text-sm font-mono">
                        {record.visit.opdNumber}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-sm">
                        {record.height ? `${record.height} cm` : "—"}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-sm">
                        {record.weight ? `${record.weight} kg` : "—"}
                      </TableCell>
                      <TableCell className="text-sm">
                        {record.bmi ? (
                          <span className={getBmiColorClass(record.bmi)}>
                            {record.bmi}
                          </span>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell className="text-sm font-mono">
                        {record.bloodPressureSystolic && record.bloodPressureDiastolic
                          ? `${record.bloodPressureSystolic}/${record.bloodPressureDiastolic}`
                          : "—"}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">
                        {record.pulseRate ? `${record.pulseRate} bpm` : "—"}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">
                        {record.temperature ? `${record.temperature}°C` : "—"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm">
                        {record.spo2 ? `${record.spo2}%` : "—"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm">
                        {record.bloodSugar ? `${record.bloodSugar} mg/dL` : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ========== Helper Functions ==========

function getBmiCategory(bmi: number): string {
  if (bmi < 18.5) return "Underweight"
  if (bmi < 25) return "Normal"
  if (bmi < 30) return "Overweight"
  return "Obese"
}

function getBmiColorClass(bmi: number): string {
  if (bmi < 18.5) return "text-amber-600 text-xs"
  if (bmi < 25) return "text-emerald-600 text-xs"
  if (bmi < 30) return "text-orange-600 text-xs"
  return "text-red-600 text-xs"
}