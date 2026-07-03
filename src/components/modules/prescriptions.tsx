"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { format } from "date-fns"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  FileText, Search, User, Plus, Trash2, Printer, Loader2,
  Stethoscope, CalendarDays, ArrowLeft, Pill,
} from "lucide-react"

import { useAppStore } from "@/lib/store"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Calendar } from "@/components/ui/calendar"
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

interface MedicineEntry {
  key: string
  medicineName: string
  morning: boolean
  afternoon: boolean
  night: boolean
  beforeFood: boolean
  days: number
  notes: string
}

const emptyMedicine = (): MedicineEntry => ({
  key: crypto.randomUUID(),
  medicineName: "",
  morning: false,
  afternoon: false,
  night: false,
  beforeFood: true,
  days: 3,
  notes: "",
})

export function PrescriptionsPage() {
  const queryClient = useQueryClient()
  const { refreshKey } = useAppStore()

  // Step 1: Select patient + visit
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [selectedVisit, setSelectedVisit] = useState<OPDVisit | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<Patient[]>([])
  const [searching, setSearching] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  // Step 2: Prescription form
  const [symptoms, setSymptoms] = useState("")
  const [diagnosis, setDiagnosis] = useState("")
  const [medicines, setMedicines] = useState<MedicineEntry[]>([emptyMedicine()])
  const [advice, setAdvice] = useState("")
  const [lifestyleAdvice, setLifestyleAdvice] = useState("")
  const [specialInstructions, setSpecialInstructions] = useState("")
  const [followUpDate, setFollowUpDate] = useState<Date | undefined>(undefined)
  const [followUpCalendarOpen, setFollowUpCalendarOpen] = useState(false)

  // Close search results on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchResults([])
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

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

  // Fetch today's visits (to filter for selected patient)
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

  // Filter visits for the selected patient
  const patientVisits = selectedPatient
    ? allVisits.filter((v) => v.patientId === selectedPatient.id)
    : []

  // Save prescription mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!selectedVisit) throw new Error("No visit selected")

      const validMedicines = medicines.filter((m) => m.medicineName.trim())
      const body = {
        visitId: selectedVisit.id,
        doctorId: selectedVisit.doctorId,
        symptoms: symptoms || undefined,
        diagnosis: diagnosis || undefined,
        advice: advice || undefined,
        lifestyleAdvice: lifestyleAdvice || undefined,
        specialInstructions: specialInstructions || undefined,
        followUpDate: followUpDate ? format(followUpDate, "yyyy-MM-dd") : undefined,
        medicines: validMedicines.map((m) => ({
          medicineName: m.medicineName,
          morning: m.morning,
          afternoon: m.afternoon,
          night: m.night,
          beforeFood: m.beforeFood,
          days: m.days,
          notes: m.notes || undefined,
        })),
      }

      const res = await fetch("/api/prescriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Failed to save prescription")
      }
      return res.json()
    },
    onSuccess: () => {
      toast.success("Prescription saved successfully")
      queryClient.invalidateQueries({ queryKey: ["prescriptions"] })
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  // Medicine handlers
  const addMedicine = () => {
    setMedicines((prev) => [...prev, emptyMedicine()])
  }

  const removeMedicine = (key: string) => {
    if (medicines.length <= 1) {
      toast.error("At least one medicine entry is required")
      return
    }
    setMedicines((prev) => prev.filter((m) => m.key !== key))
  }

  const updateMedicine = (key: string, field: keyof MedicineEntry, value: unknown) => {
    setMedicines((prev) =>
      prev.map((m) => (m.key === key ? { ...m, [field]: value } : m))
    )
  }

  const handlePrint = () => {
    window.print()
  }

  const handleSave = () => {
    const validMedicines = medicines.filter((m) => m.medicineName.trim())
    if (validMedicines.length === 0) {
      toast.error("Please add at least one medicine with a name")
      return
    }
    saveMutation.mutate()
  }

  const handleBackToSelection = () => {
    setSelectedVisit(null)
    setSymptoms("")
    setDiagnosis("")
    setMedicines([emptyMedicine()])
    setAdvice("")
    setLifestyleAdvice("")
    setSpecialInstructions("")
    setFollowUpDate(undefined)
  }

  const handleResetAll = () => {
    setSelectedPatient(null)
    setSelectedVisit(null)
    setSearchQuery("")
    setSymptoms("")
    setDiagnosis("")
    setMedicines([emptyMedicine()])
    setAdvice("")
    setLifestyleAdvice("")
    setSpecialInstructions("")
    setFollowUpDate(undefined)
  }

  // ========== STEP 1: Patient & Visit Selection ==========
  if (!selectedVisit) {
    return (
      <div className="space-y-6 max-w-2xl">
        <div>
          <h2 className="text-lg font-semibold">Select Patient & Visit</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Search for a patient, then select their OPD visit to write a prescription.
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
                  <FileText className="h-10 w-10 mx-auto mb-2 opacity-40" />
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
                        <ClipboardIcon />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm">{visit.opdNumber}</span>
                          <Badge variant="secondary" className="text-xs">
                            {visit.status}
                          </Badge>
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

  // ========== STEP 2: Prescription Form ==========
  return (
    <div className="space-y-6 print:p-0" id="prescription-print-area">
      {/* Back button and visit info header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 print:hidden">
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

      {/* Visit Info Card */}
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

      {/* Symptoms & Diagnosis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="symptoms">Symptoms</Label>
          <Textarea
            id="symptoms"
            placeholder="Describe patient symptoms..."
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            rows={4}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="diagnosis">Diagnosis</Label>
          <Textarea
            id="diagnosis"
            placeholder="Enter diagnosis..."
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            rows={4}
          />
        </div>
      </div>

      {/* Medicines */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Pill className="h-4 w-4" />
            Medicines
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {medicines.map((med, index) => (
            <MedicineRow
              key={med.key}
              medicine={med}
              index={index + 1}
              onUpdate={(field, value) => updateMedicine(med.key, field, value)}
              onRemove={() => removeMedicine(med.key)}
              canRemove={medicines.length > 1}
            />
          ))}

          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={addMedicine}
          >
            <Plus className="h-4 w-4" />
            Add Medicine
          </Button>
        </CardContent>
      </Card>

      {/* Advice Sections */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="advice">Additional Advice</Label>
          <Textarea
            id="advice"
            placeholder="Any additional advice..."
            value={advice}
            onChange={(e) => setAdvice(e.target.value)}
            rows={3}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lifestyle">Lifestyle Advice</Label>
          <Textarea
            id="lifestyle"
            placeholder="Diet, exercise, etc..."
            value={lifestyleAdvice}
            onChange={(e) => setLifestyleAdvice(e.target.value)}
            rows={3}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="special">Special Instructions</Label>
          <Textarea
            id="special"
            placeholder="Any special instructions..."
            value={specialInstructions}
            onChange={(e) => setSpecialInstructions(e.target.value)}
            rows={3}
          />
        </div>
      </div>

      {/* Follow-up Date */}
      <div className="space-y-2">
        <Label>Follow-up Date (Optional)</Label>
        <Popover open={followUpCalendarOpen} onOpenChange={setFollowUpCalendarOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="w-fit justify-start font-normal gap-2"
            >
              <CalendarDays className="h-4 w-4" />
              {followUpDate ? format(followUpDate, "PPP") : "Select follow-up date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={followUpDate}
              onSelect={(date) => {
                setFollowUpDate(date)
                setFollowUpCalendarOpen(false)
              }}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <Separator />

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 print:hidden">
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
              <FileText className="h-4 w-4" />
              Save Prescription
            </>
          )}
        </Button>
        {saveMutation.isSuccess && (
          <Button
            variant="outline"
            className="gap-2"
            onClick={handlePrint}
          >
            <Printer className="h-4 w-4" />
            Print
          </Button>
        )}
        <Button
          variant="outline"
          className="gap-2 sm:ml-auto"
          onClick={handleResetAll}
        >
          New Prescription
        </Button>
      </div>
    </div>
  )
}

// ========== Medicine Row Sub-component ==========

function MedicineRow({
  medicine,
  index,
  onUpdate,
  onRemove,
  canRemove,
}: {
  medicine: MedicineEntry
  index: number
  onUpdate: (field: keyof MedicineEntry, value: unknown) => void
  onRemove: () => void
  canRemove: boolean
}) {
  return (
    <div className="p-4 border rounded-lg space-y-3 bg-muted/20">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-muted-foreground">Medicine {index}</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
          onClick={onRemove}
          disabled={!canRemove}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {/* Medicine Name + Days */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs">Medicine Name</Label>
          <Input
            placeholder="e.g., Paracetamol 500mg"
            value={medicine.medicineName}
            onChange={(e) => onUpdate("medicineName", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Number of Days</Label>
          <Input
            type="number"
            min={1}
            value={medicine.days}
            onChange={(e) => onUpdate("days", Math.max(1, parseInt(e.target.value) || 1))}
            className="w-full"
          />
        </div>
      </div>

      {/* Timing */}
      <div className="space-y-1.5">
        <Label className="text-xs">Timing</Label>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-1.5 text-sm cursor-pointer">
            <Checkbox
              checked={medicine.morning}
              onCheckedChange={(checked) => onUpdate("morning", !!checked)}
            />
            Morning
          </label>
          <label className="flex items-center gap-1.5 text-sm cursor-pointer">
            <Checkbox
              checked={medicine.afternoon}
              onCheckedChange={(checked) => onUpdate("afternoon", !!checked)}
            />
            Afternoon
          </label>
          <label className="flex items-center gap-1.5 text-sm cursor-pointer">
            <Checkbox
              checked={medicine.night}
              onCheckedChange={(checked) => onUpdate("night", !!checked)}
            />
            Night
          </label>
        </div>
      </div>

      {/* Before/After Food */}
      <div className="space-y-1.5">
        <Label className="text-xs">Food Instruction</Label>
        <RadioGroup
          value={medicine.beforeFood ? "before" : "after"}
          onValueChange={(val) => onUpdate("beforeFood", val === "before")}
          className="flex items-center gap-4"
        >
          <label className="flex items-center gap-1.5 text-sm cursor-pointer">
            <RadioGroupItem value="before" />
            Before Food
          </label>
          <label className="flex items-center gap-1.5 text-sm cursor-pointer">
            <RadioGroupItem value="after" />
            After Food
          </label>
        </RadioGroup>
      </div>

      {/* Notes */}
      <div className="space-y-1.5">
        <Label className="text-xs">Additional Notes</Label>
        <Input
          placeholder="e.g., with water, after meals..."
          value={medicine.notes}
          onChange={(e) => onUpdate("notes", e.target.value)}
        />
      </div>
    </div>
  )
}

// Simple clipboard icon for visit cards
function ClipboardIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1"/>
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
    </svg>
  )
}