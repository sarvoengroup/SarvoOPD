"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { format } from "date-fns"
import {
  Settings, Building2, DollarSign, Info, Save, CheckCircle2,
  Phone, Mail, MapPin, Hash, FileText, Globe
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"

interface HospitalInfo {
  id?: string
  name: string
  address?: string
  phone?: string
  email?: string
  registrationNumber?: string
  gstNumber?: string
  createdAt?: string
  updatedAt?: string
}

type AppSettings = Record<string, string>

export function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Configure your hospital system preferences</p>
      </div>

      <Tabs defaultValue="hospital" className="space-y-6">
        <TabsList>
          <TabsTrigger value="hospital" className="flex items-center gap-1.5">
            <Building2 className="w-4 h-4" />
            <span className="hidden sm:inline">Hospital Info</span>
            <span className="sm:hidden">Hospital</span>
          </TabsTrigger>
          <TabsTrigger value="charges" className="flex items-center gap-1.5">
            <DollarSign className="w-4 h-4" />
            <span className="hidden sm:inline">Charges</span>
            <span className="sm:hidden">Charges</span>
          </TabsTrigger>
          <TabsTrigger value="general" className="flex items-center gap-1.5">
            <Info className="w-4 h-4" />
            <span className="hidden sm:inline">General</span>
            <span className="sm:hidden">General</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="hospital">
          <HospitalInfoTab />
        </TabsContent>
        <TabsContent value="charges">
          <ChargesTab />
        </TabsContent>
        <TabsContent value="general">
          <GeneralTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function HospitalInfoTab() {
  const queryClient = useQueryClient()

  const { data: hospital, isLoading } = useQuery({
    queryKey: ["hospital"],
    queryFn: async () => {
      const res = await fetch("/api/hospital")
      if (!res.ok) throw new Error("Failed to fetch hospital info")
      return res.json() as Promise<HospitalInfo>
    },
  })

  const [prevHospitalId, setPrevHospitalId] = useState<string | null>(null)

  const [form, setForm] = useState<HospitalInfo>({
    name: "",
    address: "",
    phone: "",
    email: "",
    registrationNumber: "",
    gstNumber: "",
  })

  const [dirty, setDirty] = useState(false)

  // Sync form when hospital data loads (adjusting state during render pattern)
  if (hospital && hospital.id !== prevHospitalId) {
    setForm({
      name: hospital.name || "",
      address: hospital.address || "",
      phone: hospital.phone || "",
      email: hospital.email || "",
      registrationNumber: hospital.registrationNumber || "",
      gstNumber: hospital.gstNumber || "",
    })
    setPrevHospitalId(hospital.id || null)
    setDirty(false)
  }

  const updateMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/hospital", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error("Failed to update hospital info")
      return res.json()
    },
    onSuccess: () => {
      toast.success("Hospital information updated successfully")
      queryClient.invalidateQueries({ queryKey: ["hospital"] })
      setDirty(false)
    },
    onError: () => {
      toast.error("Failed to update hospital information")
    },
  })

  const handleSave = () => {
    if (!form.name.trim()) {
      toast.error("Hospital name is required")
      return
    }
    updateMutation.mutate()
  }

  const updateField = (key: keyof HospitalInfo, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setDirty(true)
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6 space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Building2 className="w-5 h-5" />
          Hospital Information
        </CardTitle>
        <CardDescription>
          Update your hospital&apos;s details. This information will appear on bills and receipts.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="h-name" className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
              Hospital Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="h-name"
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="Enter hospital name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="h-phone" className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-muted-foreground" />
              Phone Number
            </Label>
            <Input
              id="h-phone"
              value={form.phone || ""}
              onChange={(e) => updateField("phone", e.target.value)}
              placeholder="Enter phone number"
            />
          </div>
          <div className="md:col-span-2 space-y-2">
            <Label htmlFor="h-address" className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
              Address
            </Label>
            <Input
              id="h-address"
              value={form.address || ""}
              onChange={(e) => updateField("address", e.target.value)}
              placeholder="Enter full address"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="h-email" className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-muted-foreground" />
              Email
            </Label>
            <Input
              id="h-email"
              type="email"
              value={form.email || ""}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="Enter email address"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="h-reg" className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-muted-foreground" />
              Registration Number
            </Label>
            <Input
              id="h-reg"
              value={form.registrationNumber || ""}
              onChange={(e) => updateField("registrationNumber", e.target.value)}
              placeholder="Enter registration number"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="h-gst" className="flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-muted-foreground" />
              GST Number
            </Label>
            <Input
              id="h-gst"
              value={form.gstNumber || ""}
              onChange={(e) => updateField("gstNumber", e.target.value)}
              placeholder="Enter GST number"
            />
          </div>
        </div>

        <Separator />

        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            disabled={updateMutation.isPending || !dirty}
          >
            {updateMutation.isPending ? (
              <div className="animate-spin h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full mr-2" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function ChargesTab() {
  const queryClient = useQueryClient()

  const { data: settings, isLoading } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const res = await fetch("/api/settings")
      if (!res.ok) throw new Error("Failed to fetch settings")
      return res.json() as Promise<AppSettings>
    },
  })

  const [settingsLoaded, setSettingsLoaded] = useState(false)

  const [form, setForm] = useState({
    registration_fee: "100",
    bill_number_prefix: "BILL",
    opd_number_prefix: "OPD",
    uhid_prefix: "UHID",
  })

  const [dirty, setDirty] = useState(false)

  // Sync form when settings data loads (adjusting state during render pattern)
  if (settings && !settingsLoaded) {
    setForm({
      registration_fee: settings.registration_fee || "100",
      bill_number_prefix: settings.bill_number_prefix || "BILL",
      opd_number_prefix: settings.opd_number_prefix || "OPD",
      uhid_prefix: settings.uhid_prefix || "UHID",
    })
    setSettingsLoaded(true)
    setDirty(false)
  }

  const updateMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error("Failed to update settings")
      return res.json()
    },
    onSuccess: () => {
      toast.success("Charges settings updated successfully")
      queryClient.invalidateQueries({ queryKey: ["settings"] })
      setDirty(false)
    },
    onError: () => {
      toast.error("Failed to update charges settings")
    },
  })

  const handleSave = () => {
    if (!form.registration_fee || Number(form.registration_fee) < 0) {
      toast.error("Please enter a valid registration fee")
      return
    }
    if (!form.bill_number_prefix.trim()) {
      toast.error("Bill number prefix is required")
      return
    }
    if (!form.opd_number_prefix.trim()) {
      toast.error("OPD number prefix is required")
      return
    }
    if (!form.uhid_prefix.trim()) {
      toast.error("UHID prefix is required")
      return
    }
    updateMutation.mutate()
  }

  const updateField = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setDirty(true)
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6 space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <DollarSign className="w-5 h-5" />
          Charges & Numbering
        </CardTitle>
        <CardDescription>
          Configure default charges and auto-number prefixes used throughout the system.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="s-reg-fee" className="flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-muted-foreground" />
              Registration Fee (₹)
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
              <Input
                id="s-reg-fee"
                type="number"
                value={form.registration_fee}
                onChange={(e) => updateField("registration_fee", e.target.value)}
                className="pl-7"
                min={0}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Default registration fee applied to new bills
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="s-bill-prefix" className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-muted-foreground" />
              Bill Number Prefix
            </Label>
            <Input
              id="s-bill-prefix"
              value={form.bill_number_prefix}
              onChange={(e) => updateField("bill_number_prefix", e.target.value)}
              placeholder="e.g., BILL"
            />
            <p className="text-xs text-muted-foreground">
              Bills will be numbered as {form.bill_number_prefix || "BILL"}0001, {form.bill_number_prefix || "BILL"}0002, etc.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="s-opd-prefix" className="flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-muted-foreground" />
              OPD Number Prefix
            </Label>
            <Input
              id="s-opd-prefix"
              value={form.opd_number_prefix}
              onChange={(e) => updateField("opd_number_prefix", e.target.value)}
              placeholder="e.g., OPD"
            />
            <p className="text-xs text-muted-foreground">
              OPD visits will be numbered as {form.opd_number_prefix || "OPD"}0001, {form.opd_number_prefix || "OPD"}0002, etc.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="s-uhid-prefix" className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-muted-foreground" />
              UHID Prefix
            </Label>
            <Input
              id="s-uhid-prefix"
              value={form.uhid_prefix}
              onChange={(e) => updateField("uhid_prefix", e.target.value)}
              placeholder="e.g., UHID"
            />
            <p className="text-xs text-muted-foreground">
              Patient IDs will be formatted as {form.uhid_prefix || "UHID"}0001, {form.uhid_prefix || "UHID"}0002, etc.
            </p>
          </div>
        </div>

        <Separator />

        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            disabled={updateMutation.isPending || !dirty}
          >
            {updateMutation.isPending ? (
              <div className="animate-spin h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full mr-2" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function GeneralTab() {
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const res = await fetch("/api/settings")
      return res.json() as Promise<AppSettings>
    },
  })

  const { data: hospital } = useQuery({
    queryKey: ["hospital"],
    queryFn: async () => {
      const res = await fetch("/api/hospital")
      return res.json() as Promise<HospitalInfo>
    },
  })

  const infoItems = [
    {
      label: "System Name",
      value: "OPD Management System",
      icon: Settings,
    },
    {
      label: "Version",
      value: "1.0.0",
      icon: CheckCircle2,
    },
    {
      label: "Framework",
      value: "Next.js 16 + TypeScript",
      icon: Globe,
    },
    {
      label: "Database",
      value: "SQLite (Prisma ORM)",
      icon: FileText,
    },
    {
      label: "Hospital Name",
      value: hospital?.name || "Not configured",
      icon: Building2,
    },
    {
      label: "Last Configured",
      value: hospital?.updatedAt
        ? format(new Date(hospital.updatedAt), "dd MMM yyyy, hh:mm a")
        : "Never",
      icon: Phone,
    },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Info className="w-5 h-5" />
          System Information
        </CardTitle>
        <CardDescription>
          General information about the OPD Management System.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-1">
          {infoItems.map((item, i) => {
            const Icon = item.icon
            return (
              <div key={i}>
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-muted text-muted-foreground">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-medium">{item.label}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">{item.value}</span>
                </div>
                {i < infoItems.length - 1 && <Separator />}
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}