"use client"

import { useState, useEffect, useMemo } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { format } from "date-fns"
import {
  Receipt, Search, CreditCard, Banknote, Smartphone, Printer,
  ChevronRight, CheckCircle2, AlertCircle, X
} from "lucide-react"
import { useAppStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog"

interface Patient {
  id: string
  uhid: string
  name: string
  age?: number
  gender: string
  mobileNumber?: string
}

interface Visit {
  id: string
  opdNumber: string
  tokenNumber?: number
  visitDate: string
  status: string
  consultationFee: number
  doctor: { id: string; name: string; qualification?: string }
  department?: { id: string; name: string } | null
  patient: Patient
  bills: Bill[]
}

interface Bill {
  id: string
  billNumber: string
  visitId: string
  registrationFee: number
  consultationFee: number
  otherCharges: number
  discountType?: string | null
  discountValue: number
  totalAmount: number
  paidAmount: number
  status: string
  createdAt: string
  visit: Visit
  payments: Payment[]
}

interface Payment {
  id: string
  amount: number
  mode: string
  referenceNumber?: string | null
  createdAt: string
}

interface HospitalInfo {
  id: string
  name: string
  address?: string
  phone?: string
  email?: string
  registrationNumber?: string
  gstNumber?: string
}

export function BillingPage() {
  const queryClient = useQueryClient()
  const navigate = useAppStore((s) => s.navigate)

  // Patient search
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<Patient[]>([])
  const [searching, setSearching] = useState(false)
  const [showSearchDropdown, setShowSearchDropdown] = useState(false)

  // Selected patient and visit
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [patientVisits, setPatientVisits] = useState<Visit[]>([])
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null)
  const [loadingVisits, setLoadingVisits] = useState(false)

  // Bill form
  const [registrationFee, setRegistrationFee] = useState(100)
  const [consultationFee, setConsultationFee] = useState(0)
  const [otherCharges, setOtherCharges] = useState(0)
  const [discountType, setDiscountType] = useState("none")
  const [discountValue, setDiscountValue] = useState(0)
  const [paymentMode, setPaymentMode] = useState("cash")
  const [referenceNumber, setReferenceNumber] = useState("")
  const [paidAmount, setPaidAmount] = useState(0)

  // Receipt
  const [createdBill, setCreatedBill] = useState<Bill | null>(null)
  const [showReceipt, setShowReceipt] = useState(false)

  // View bill dialog
  const [viewBill, setViewBill] = useState<Bill | null>(null)

  // Fetch settings for registration fee
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const res = await fetch("/api/settings")
      return res.json() as Promise<Record<string, string>>
    },
  })

  // Fetch hospital info
  const { data: hospital } = useQuery({
    queryKey: ["hospital"],
    queryFn: async () => {
      const res = await fetch("/api/hospital")
      return res.json() as Promise<HospitalInfo>
    },
  })

  // Fetch recent bills via today's visits
  const { data: recentBills, isLoading: loadingBills } = useQuery({
    queryKey: ["recent-bills"],
    queryFn: async () => {
      const today = format(new Date(), "yyyy-MM-dd")
      const res = await fetch(`/api/opd-visits?date=${today}`)
      const visits = (await res.json()) as Visit[]
      // Get bills from today's visits
      const allBills: Bill[] = []
      for (const v of visits) {
        const billRes = await fetch(`/api/patients/${v.patientId}`)
        if (billRes.ok) {
          const patient = (await billRes.json()) as Patient & { opdVisits: Visit[] }
          for (const pv of patient.opdVisits) {
            if (pv.bills && pv.bills.length > 0) {
              allBills.push(...pv.bills)
            }
          }
        }
      }
      return allBills.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 20)
    },
    staleTime: 30000,
  })

  // Set registration fee from settings
  useEffect(() => {
    if (settings?.registration_fee) {
      setRegistrationFee(Number(settings.registration_fee) || 100)
    }
  }, [settings])

  // Search patients
  const searchTimerRef = useState<ReturnType<typeof setTimeout> | null>(null)[0]
  const [timerRef, setTimerRef] = useState<ReturnType<typeof setTimeout> | null>(null)

  const handleSearch = (query: string) => {
    setSearchQuery(query)
    if (timerRef) clearTimeout(timerRef)
    if (query.length < 2) {
      setSearchResults([])
      setShowSearchDropdown(false)
      return
    }
    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
        const data = await res.json()
        setSearchResults(data)
        setShowSearchDropdown(data.length > 0)
      } catch {
        setSearchResults([])
      } finally {
        setSearching(false)
      }
    }, 300)
    setTimerRef(timer)
  }

  const selectPatient = async (patient: Patient) => {
    setSelectedPatient(patient)
    setShowSearchDropdown(false)
    setSearchQuery("")
    setLoadingVisits(true)
    setSelectedVisit(null)
    setCreatedBill(null)
    try {
      const res = await fetch(`/api/patients/${patient.id}`)
      const data = await res.json()
      const unbilledVisits = (data.opdVisits || [])
        .filter((v: Visit) => !v.bills || v.bills.length === 0)
        .filter((v: Visit) => v.status === "completed")
      setPatientVisits(unbilledVisits)
    } catch {
      setPatientVisits([])
      toast.error("Failed to load patient visits")
    } finally {
      setLoadingVisits(false)
    }
  }

  const selectVisit = (visit: Visit) => {
    setSelectedVisit(visit)
    setConsultationFee(visit.consultationFee || 0)
    setCreatedBill(null)
  }

  // Calculations
  const subtotal = registrationFee + consultationFee + otherCharges
  const discountAmount = useMemo(() => {
    if (discountType === "flat") return discountValue || 0
    if (discountType === "percentage") return (subtotal * (discountValue || 0)) / 100
    return 0
  }, [discountType, discountValue, subtotal])
  const totalAmount = subtotal - discountAmount

  useEffect(() => {
    setPaidAmount(totalAmount)
  }, [totalAmount])

  // Create bill mutation
  const createBillMutation = useMutation({
    mutationFn: async () => {
      if (!selectedVisit) throw new Error("No visit selected")
      const res = await fetch("/api/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitId: selectedVisit.id,
          consultationFee,
          otherCharges,
          discountType: discountType === "none" ? null : discountType,
          discountValue,
          paidAmount,
          paymentMode,
          referenceNumber: referenceNumber || undefined,
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to create bill")
      }
      return res.json() as Promise<Bill>
    },
    onSuccess: (bill) => {
      toast.success("Bill generated successfully!")
      setCreatedBill(bill)
      setShowReceipt(true)
      queryClient.invalidateQueries({ queryKey: ["recent-bills"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to create bill")
    },
  })

  const handleGenerateBill = () => {
    if (!selectedVisit) {
      toast.error("Please select a visit")
      return
    }
    if (paidAmount <= 0 && totalAmount > 0) {
      toast.error("Payment amount must be greater than 0")
      return
    }
    createBillMutation.mutate()
  }

  const handlePrint = () => {
    window.print()
  }

  const resetForm = () => {
    setSelectedPatient(null)
    setSelectedVisit(null)
    setPatientVisits([])
    setConsultationFee(0)
    setOtherCharges(0)
    setDiscountType("none")
    setDiscountValue(0)
    setPaymentMode("cash")
    setReferenceNumber("")
    setPaidAmount(0)
    setCreatedBill(null)
    setShowReceipt(false)
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { label: string; className: string }> = {
      paid: { label: "Paid", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400" },
      partial: { label: "Partial", className: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" },
      pending: { label: "Pending", className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" },
    }
    const v = variants[status] || variants.pending
    return <Badge variant="outline" className={v.className}>{v.label}</Badge>
  }

  const getPaymentModeLabel = (mode: string) => {
    const m: Record<string, string> = { cash: "Cash", upi: "UPI", card: "Card" }
    return m[mode] || mode
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Billing</h1>
          <p className="text-muted-foreground">Generate and manage patient bills</p>
        </div>
        {selectedPatient && (
          <Button variant="outline" onClick={resetForm}>
            <X className="w-4 h-4 mr-2" />
            New Bill
          </Button>
        )}
      </div>

      {/* Receipt Dialog (printable) */}
      <Dialog open={showReceipt && !!createdBill} onOpenChange={setShowReceipt}>
        <DialogContent className="max-w-lg print:shadow-none print:border-none print:p-0 print:bg-white">
          <DialogHeader className="sr-only print:hidden">
            <DialogTitle>Bill Receipt</DialogTitle>
            <DialogDescription>Bill has been generated</DialogDescription>
          </DialogHeader>
          {createdBill && hospital && (
            <BillReceipt
              bill={createdBill}
              hospital={hospital}
              settings={settings || {}}
            />
          )}
          <div className="flex gap-2 print:hidden mt-4">
            <Button onClick={handlePrint} className="flex-1">
              <Printer className="w-4 h-4 mr-2" />
              Print Receipt
            </Button>
            <Button variant="outline" onClick={() => { setShowReceipt(false); resetForm() }} className="flex-1">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Bill Dialog */}
      <Dialog open={!!viewBill} onOpenChange={() => setViewBill(null)}>
        <DialogContent className="max-w-lg print:shadow-none print:border-none print:p-0 print:bg-white">
          <DialogHeader className="sr-only print:hidden">
            <DialogTitle>Bill Details</DialogTitle>
          </DialogHeader>
          {viewBill && hospital && (
            <BillReceipt
              bill={viewBill}
              hospital={hospital}
              settings={settings || {}}
            />
          )}
          <div className="flex gap-2 print:hidden mt-4">
            <Button onClick={handlePrint} className="flex-1">
              <Printer className="w-4 h-4 mr-2" />
              Print Receipt
            </Button>
            <Button variant="outline" onClick={() => setViewBill(null)} className="flex-1">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Bill Creation */}
        <div className="lg:col-span-2 space-y-6">
          {!selectedPatient ? (
            /* Step 1: Patient Search */
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Search className="w-5 h-5" />
                  Search Patient
                </CardTitle>
                <CardDescription>Search by name, UHID, or mobile number to start billing</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Input
                    placeholder="Search patient by name, UHID, or mobile..."
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    onFocus={() => searchResults.length > 0 && setShowSearchDropdown(true)}
                    className="pr-10"
                  />
                  {searching && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                    </div>
                  )}
                  {showSearchDropdown && (
                    <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-64 overflow-y-auto">
                      {searchResults.map((p) => (
                        <button
                          key={p.id}
                          className="w-full px-3 py-2.5 text-left hover:bg-accent flex items-center justify-between border-b last:border-0"
                          onClick={() => selectPatient(p)}
                        >
                          <div>
                            <p className="font-medium text-sm">{p.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {p.uhid} {p.age ? `• ${p.age}y` : ""} {p.gender ? `• ${p.gender}` : ""}
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : !selectedVisit ? (
            /* Step 2: Visit Selection */
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Select Visit
                </CardTitle>
                <CardDescription>
                  Patient: <span className="font-medium">{selectedPatient.name}</span> ({selectedPatient.uhid})
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingVisits ? (
                  <div className="space-y-3">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                ) : patientVisits.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p>No unbilled completed visits found for this patient.</p>
                    <p className="text-sm mt-1">Only completed visits without bills are shown.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {patientVisits.map((visit) => (
                      <button
                        key={visit.id}
                        className="w-full text-left p-3 rounded-lg border hover:bg-accent/50 transition-colors"
                        onClick={() => selectVisit(visit)}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-sm">
                              {visit.opdNumber} {visit.tokenNumber ? `• Token #${visit.tokenNumber}` : ""}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {visit.doctor?.name} {visit.doctor?.qualification ? `(${visit.doctor.qualification})` : ""}
                              {visit.department ? ` • ${visit.department.name}` : ""}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-medium">₹{visit.consultationFee || 0}</p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(visit.visitDate), "dd MMM yyyy")}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            /* Step 3: Bill Form */
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Receipt className="w-5 h-5" />
                  Create Bill
                </CardTitle>
                <CardDescription>
                  {selectedPatient.name} — {selectedVisit.opdNumber} — {selectedVisit.doctor?.name}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Patient & Doctor Info */}
                <div className="grid grid-cols-2 gap-4 p-3 bg-muted/50 rounded-lg text-sm">
                  <div>
                    <span className="text-muted-foreground">Patient</span>
                    <p className="font-medium">{selectedPatient.name}</p>
                    <p className="text-xs text-muted-foreground">{selectedPatient.uhid}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Doctor</span>
                    <p className="font-medium">{selectedVisit.doctor?.name}</p>
                    <p className="text-xs text-muted-foreground">{selectedVisit.department?.name || ""}</p>
                  </div>
                </div>

                {/* Charges */}
                <div className="space-y-4">
                  <h3 className="font-medium text-sm">Charges</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="regFee">Registration Fee</Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                        <Input
                          id="regFee"
                          type="number"
                          value={registrationFee}
                          onChange={(e) => setRegistrationFee(Number(e.target.value) || 0)}
                          className="pl-7"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="consFee">Consultation Fee</Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                        <Input
                          id="consFee"
                          type="number"
                          value={consultationFee}
                          onChange={(e) => setConsultationFee(Number(e.target.value) || 0)}
                          className="pl-7"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="otherCharges">Other Charges</Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                        <Input
                          id="otherCharges"
                          type="number"
                          value={otherCharges}
                          onChange={(e) => setOtherCharges(Number(e.target.value) || 0)}
                          className="pl-7"
                          placeholder="0"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Discount */}
                <div className="space-y-4">
                  <h3 className="font-medium text-sm">Discount</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Discount Type</Label>
                      <Select value={discountType} onValueChange={setDiscountType}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          <SelectItem value="flat">Flat</SelectItem>
                          <SelectItem value="percentage">Percentage (%)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {discountType !== "none" && (
                      <div className="space-y-2">
                        <Label htmlFor="discValue">
                          Discount {discountType === "percentage" ? "(%)" : "(₹)"}
                        </Label>
                        <Input
                          id="discValue"
                          type="number"
                          value={discountValue}
                          onChange={(e) => setDiscountValue(Number(e.target.value) || 0)}
                          min={0}
                          max={discountType === "percentage" ? 100 : undefined}
                        />
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Summary */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">₹{subtotal.toFixed(2)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>Discount ({discountType})</span>
                      <span>-₹{discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total Amount</span>
                    <span>₹{totalAmount.toFixed(2)}</span>
                  </div>
                </div>

                {/* Payment */}
                <div className="space-y-4">
                  <h3 className="font-medium text-sm">Payment</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="paidAmt">Amount to Pay</Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                        <Input
                          id="paidAmt"
                          type="number"
                          value={paidAmount}
                          onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
                          className="pl-7"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Payment Mode</Label>
                      <RadioGroup value={paymentMode} onValueChange={setPaymentMode} className="flex gap-3 pt-1">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="cash" id="pm-cash" />
                          <Label htmlFor="pm-cash" className="flex items-center gap-1.5 cursor-pointer font-normal">
                            <Banknote className="w-4 h-4" /> Cash
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="upi" id="pm-upi" />
                          <Label htmlFor="pm-upi" className="flex items-center gap-1.5 cursor-pointer font-normal">
                            <Smartphone className="w-4 h-4" /> UPI
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="card" id="pm-card" />
                          <Label htmlFor="pm-card" className="flex items-center gap-1.5 cursor-pointer font-normal">
                            <CreditCard className="w-4 h-4" /> Card
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>
                  </div>
                  {(paymentMode === "upi" || paymentMode === "card") && (
                    <div className="space-y-2">
                      <Label htmlFor="refNum">Reference Number (Optional)</Label>
                      <Input
                        id="refNum"
                        placeholder="Enter transaction reference"
                        value={referenceNumber}
                        onChange={(e) => setReferenceNumber(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  onClick={handleGenerateBill}
                  disabled={createBillMutation.isPending}
                >
                  {createBillMutation.isPending ? (
                    <div className="animate-spin h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full mr-2" />
                  ) : (
                    <Receipt className="w-4 h-4 mr-2" />
                  )}
                  Generate Bill
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Recent Bills */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Bills</CardTitle>
              <CardDescription>Today&apos;s billing activity</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingBills ? (
                <div className="space-y-3">
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ) : !recentBills || recentBills.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No bills generated today</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {recentBills.map((bill) => (
                    <button
                      key={bill.id}
                      className="w-full text-left p-3 rounded-lg border hover:bg-accent/50 transition-colors"
                      onClick={() => setViewBill(bill)}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{bill.billNumber}</span>
                        {getStatusBadge(bill.status)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {bill.visit?.patient?.name || "Unknown"}
                      </p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-sm font-semibold">₹{bill.totalAmount.toFixed(2)}</span>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(bill.createdAt), "hh:mm a")}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function BillReceipt({
  bill,
  hospital,
  settings,
}: {
  bill: Bill
  hospital: HospitalInfo
  settings: Record<string, string>
}) {
  const discountAmount =
    bill.discountType === "flat"
      ? bill.discountValue
      : bill.discountType === "percentage"
        ? ((bill.registrationFee + bill.consultationFee + bill.otherCharges) * bill.discountValue) / 100
        : 0
  const subtotal = bill.registrationFee + bill.consultationFee + bill.otherCharges

  return (
    <div className="print:py-4 space-y-4">
      {/* Hospital Header */}
      <div className="text-center space-y-1">
        <h2 className="text-xl font-bold">{hospital.name || "Hospital"}</h2>
        {hospital.address && <p className="text-sm text-muted-foreground">{hospital.address}</p>}
        <div className="flex justify-center gap-4 text-xs text-muted-foreground">
          {hospital.phone && <span>Tel: {hospital.phone}</span>}
          {hospital.email && <span>Email: {hospital.email}</span>}
        </div>
        {(hospital.registrationNumber || hospital.gstNumber) && (
          <div className="flex justify-center gap-4 text-xs text-muted-foreground">
            {hospital.registrationNumber && <span>Reg: {hospital.registrationNumber}</span>}
            {hospital.gstNumber && <span>GST: {hospital.gstNumber}</span>}
          </div>
        )}
      </div>

      <Separator />

      {/* Bill Info */}
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div>
          <span className="text-muted-foreground">Bill No:</span>
          <p className="font-medium">{bill.billNumber}</p>
        </div>
        <div className="text-right">
          <span className="text-muted-foreground">Date:</span>
          <p className="font-medium">{format(new Date(bill.createdAt), "dd MMM yyyy, hh:mm a")}</p>
        </div>
      </div>

      {/* Patient Info */}
      <div className="grid grid-cols-2 gap-2 text-sm bg-muted/50 p-3 rounded-lg">
        <div>
          <span className="text-muted-foreground">Patient:</span>
          <p className="font-medium">{bill.visit?.patient?.name || "N/A"}</p>
        </div>
        <div>
          <span className="text-muted-foreground">UHID:</span>
          <p className="font-medium">{bill.visit?.patient?.uhid || "N/A"}</p>
        </div>
        <div>
          <span className="text-muted-foreground">Doctor:</span>
          <p className="font-medium">{bill.visit?.doctor?.name || "N/A"}</p>
        </div>
        <div>
          <span className="text-muted-foreground">OPD No:</span>
          <p className="font-medium">{bill.visit?.opdNumber || "N/A"}</p>
        </div>
      </div>

      {/* Charges Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Registration Fee</TableCell>
            <TableCell className="text-right">₹{bill.registrationFee.toFixed(2)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Consultation Fee</TableCell>
            <TableCell className="text-right">₹{bill.consultationFee.toFixed(2)}</TableCell>
          </TableRow>
          {bill.otherCharges > 0 && (
            <TableRow>
              <TableCell>Other Charges</TableCell>
              <TableCell className="text-right">₹{bill.otherCharges.toFixed(2)}</TableCell>
            </TableRow>
          )}
          <TableRow>
            <TableCell className="font-medium">Subtotal</TableCell>
            <TableCell className="text-right font-medium">₹{subtotal.toFixed(2)}</TableCell>
          </TableRow>
          {discountAmount > 0 && (
            <TableRow>
              <TableCell className="text-emerald-600">
                Discount ({bill.discountType === "percentage" ? `${bill.discountValue}%` : "Flat"})
              </TableCell>
              <TableCell className="text-right text-emerald-600">-₹{discountAmount.toFixed(2)}</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <Separator />

      {/* Totals */}
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between text-lg font-bold">
          <span>Total</span>
          <span>₹{bill.totalAmount.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Amount Paid</span>
          <span className="font-medium text-emerald-600">₹{bill.paidAmount.toFixed(2)}</span>
        </div>
        {bill.paidAmount < bill.totalAmount && (
          <div className="flex justify-between text-red-600">
            <span>Balance Due</span>
            <span>₹{(bill.totalAmount - bill.paidAmount).toFixed(2)}</span>
          </div>
        )}
      </div>

      {/* Payment Info */}
      {bill.payments && bill.payments.length > 0 && (
        <div className="text-sm space-y-1">
          <Separator />
          <div className="flex justify-between">
            <span className="text-muted-foreground">Payment Mode</span>
            <span className="font-medium capitalize">
              {bill.payments[0].mode === "upi" ? "UPI" : bill.payments[0].mode}
            </span>
          </div>
          {bill.payments[0].referenceNumber && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Reference</span>
              <span className="font-mono text-xs">{bill.payments[0].referenceNumber}</span>
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="text-center text-xs text-muted-foreground pt-2 space-y-1">
        <p>Thank you for your visit!</p>
        <p>This is a computer-generated receipt.</p>
      </div>
    </div>
  )
}