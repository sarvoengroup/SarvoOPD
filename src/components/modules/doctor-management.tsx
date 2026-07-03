"use client"

import { useState, useEffect } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { format } from "date-fns"
import {
  Plus, Pencil, Trash2, Stethoscope, Loader2, Users, Mail, Phone,
} from "lucide-react"
import { useAppStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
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

const DAYS = [
  { label: "Mon", value: "1" },
  { label: "Tue", value: "2" },
  { label: "Wed", value: "3" },
  { label: "Thu", value: "4" },
  { label: "Fri", value: "5" },
  { label: "Sat", value: "6" },
  { label: "Sun", value: "7" },
]

interface Department {
  id: string
  name: string
  isActive: boolean
}

interface Doctor {
  id: string
  name: string
  qualification: string | null
  departmentId: string | null
  registrationNumber: string | null
  consultationFee: number
  availableDays: string
  mobileNumber: string | null
  email: string | null
  isActive: boolean
  department: Department | null
  _count: { opdVisits: number }
}

interface DoctorFormData {
  name: string
  qualification: string
  departmentId: string
  registrationNumber: string
  consultationFee: string
  availableDays: string[]
  mobileNumber: string
  email: string
}

const emptyForm: DoctorFormData = {
  name: "",
  qualification: "",
  departmentId: "",
  registrationNumber: "",
  consultationFee: "",
  availableDays: ["1", "2", "3", "4", "5", "6"],
  mobileNumber: "",
  email: "",
}

export function DoctorManagementPage() {
  const queryClient = useQueryClient()
  const triggerRefresh = useAppStore((s) => s.triggerRefresh)

  // Fetch all doctors (including inactive)
  const { data: doctors, isLoading } = useQuery<Doctor[]>({
    queryKey: ["doctors-all"],
    queryFn: async () => {
      const res = await fetch("/api/doctors?all=true")
      if (!res.ok) throw new Error("Failed to fetch")
      return res.json()
    },
  })

  // Fetch departments for the select
  const { data: departments } = useQuery<Department[]>({
    queryKey: ["departments"],
    queryFn: async () => {
      const res = await fetch("/api/departments")
      if (!res.ok) throw new Error("Failed to fetch")
      return res.json()
    },
  })

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: DoctorFormData) => {
      const res = await fetch("/api/doctors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          qualification: data.qualification || null,
          departmentId: data.departmentId || null,
          registrationNumber: data.registrationNumber || null,
          consultationFee: parseFloat(data.consultationFee) || 0,
          availableDays: data.availableDays.join(","),
          mobileNumber: data.mobileNumber || null,
          email: data.email || null,
        }),
      })
      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.error || "Failed to create")
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctors-all"] })
      queryClient.invalidateQueries({ queryKey: ["doctors"] })
      triggerRefresh()
      toast.success("Doctor added successfully")
      closeDialog()
    },
    onError: (err) => toast.error(err.message),
  })

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: DoctorFormData }) => {
      const res = await fetch(`/api/doctors/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          qualification: data.qualification || null,
          departmentId: data.departmentId || null,
          registrationNumber: data.registrationNumber || null,
          consultationFee: parseFloat(data.consultationFee) || 0,
          availableDays: data.availableDays.join(","),
          mobileNumber: data.mobileNumber || null,
          email: data.email || null,
        }),
      })
      if (!res.ok) throw new Error("Failed to update")
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctors-all"] })
      queryClient.invalidateQueries({ queryKey: ["doctors"] })
      triggerRefresh()
      toast.success("Doctor updated successfully")
      closeDialog()
    },
    onError: () => toast.error("Failed to update doctor"),
  })

  // Deactivate (delete) mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/doctors/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to deactivate")
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctors-all"] })
      queryClient.invalidateQueries({ queryKey: ["doctors"] })
      triggerRefresh()
      toast.success("Doctor deactivated successfully")
      setDeleteId(null)
    },
    onError: () => toast.error("Failed to deactivate doctor"),
  })

  // Toggle active mutation
  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/doctors/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !isActive }),
      })
      if (!res.ok) throw new Error("Failed to toggle")
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctors-all"] })
      queryClient.invalidateQueries({ queryKey: ["doctors"] })
      triggerRefresh()
      toast.success("Doctor status updated")
    },
    onError: () => toast.error("Failed to update status"),
  })

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editDoctor, setEditDoctor] = useState<Doctor | null>(null)
  const [form, setForm] = useState<DoctorFormData>(emptyForm)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const closeDialog = () => {
    setDialogOpen(false)
    setEditDoctor(null)
    setForm(emptyForm)
  }

  const openCreate = () => {
    setEditDoctor(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (doc: Doctor) => {
    setEditDoctor(doc)
    setForm({
      name: doc.name,
      qualification: doc.qualification || "",
      departmentId: doc.departmentId || "",
      registrationNumber: doc.registrationNumber || "",
      consultationFee: String(doc.consultationFee),
      availableDays: doc.availableDays ? doc.availableDays.split(",") : [],
      mobileNumber: doc.mobileNumber || "",
      email: doc.email || "",
    })
    setDialogOpen(true)
  }

  const toggleDay = (day: string) => {
    setForm((prev) => ({
      ...prev,
      availableDays: prev.availableDays.includes(day)
        ? prev.availableDays.filter((d) => d !== day)
        : [...prev.availableDays, day].sort(),
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error("Doctor name is required")
      return
    }
    if (editDoctor) {
      updateMutation.mutate({ id: editDoctor.id, data: form })
    } else {
      createMutation.mutate(form)
    }
  }

  const getDayLabel = (dayVal: string) => {
    return DAYS.find((d) => d.value === dayVal)?.label || ""
  }

  const isSubmitting = createMutation.isPending || updateMutation.isPending

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Doctors</h1>
          <p className="text-muted-foreground text-sm">Manage hospital doctors and their schedules</p>
        </div>
        <Button onClick={openCreate} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Doctor
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : !doctors?.length ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Stethoscope className="h-12 w-12 mb-3 opacity-40" />
              <p className="text-sm">No doctors found</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={openCreate}>
                <Plus className="h-4 w-4 mr-2" />
                Add Doctor
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden md:table-cell">Qualification</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead className="text-right">Fee</TableHead>
                    <TableHead className="hidden lg:table-cell">Available Days</TableHead>
                    <TableHead className="text-center">Active</TableHead>
                    <TableHead className="hidden sm:table-cell text-center">Patients</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {doctors.map((doc) => (
                    <TableRow key={doc.id} className={!doc.isActive ? "opacity-60" : ""}>
                      <TableCell>
                        <div className="font-medium">{doc.name}</div>
                        <div className="text-xs text-muted-foreground md:hidden">
                          {doc.qualification}
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {doc.qualification || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-normal">
                          {doc.department?.name || "Unassigned"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {doc.consultationFee > 0 ? `₹${doc.consultationFee}` : "—"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {(doc.availableDays || "").split(",").map((d) => (
                            <span
                              key={d}
                              className="inline-flex items-center justify-center rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium"
                            >
                              {getDayLabel(d)}
                            </span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={doc.isActive}
                          onCheckedChange={() =>
                            toggleMutation.mutate({ id: doc.id, isActive: doc.isActive })
                          }
                          disabled={toggleMutation.isPending}
                        />
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-center">
                        <div className="flex items-center justify-center gap-1 text-muted-foreground">
                          <Users className="h-3.5 w-3.5" />
                          <span className="text-sm">{doc._count.opdVisits}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openEdit(doc)}
                          >
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Edit</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => setDeleteId(doc.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Deactivate</span>
                          </Button>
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

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{editDoctor ? "Edit Doctor" : "Add Doctor"}</DialogTitle>
            <DialogDescription>
              {editDoctor ? "Update doctor information" : "Register a new doctor in the system"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <ScrollArea className="max-h-[60vh] pr-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-2">
                <div className="space-y-2">
                  <Label htmlFor="doc-name">Name *</Label>
                  <Input
                    id="doc-name"
                    placeholder="Dr. John Smith"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    autoFocus
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doc-qual">Qualification</Label>
                  <Input
                    id="doc-qual"
                    placeholder="MBBS, MD, etc."
                    value={form.qualification}
                    onChange={(e) => setForm((p) => ({ ...p, qualification: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doc-dept">Department</Label>
                  <Select
                    value={form.departmentId}
                    onValueChange={(v) => setForm((p) => ({ ...p, departmentId: v }))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments?.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doc-reg">Registration Number</Label>
                  <Input
                    id="doc-reg"
                    placeholder="MCIN-12345"
                    value={form.registrationNumber}
                    onChange={(e) => setForm((p) => ({ ...p, registrationNumber: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doc-fee">Consultation Fee (₹)</Label>
                  <Input
                    id="doc-fee"
                    type="number"
                    min="0"
                    step="50"
                    placeholder="500"
                    value={form.consultationFee}
                    onChange={(e) => setForm((p) => ({ ...p, consultationFee: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doc-mobile">Mobile</Label>
                  <Input
                    id="doc-mobile"
                    placeholder="+91 98765 43210"
                    value={form.mobileNumber}
                    onChange={(e) => setForm((p) => ({ ...p, mobileNumber: e.target.value }))}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="doc-email">Email</Label>
                  <Input
                    id="doc-email"
                    type="email"
                    placeholder="doctor@hospital.com"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Available Days</Label>
                  <div className="flex flex-wrap gap-3">
                    {DAYS.map((day) => (
                      <label
                        key={day.value}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <Checkbox
                          checked={form.availableDays.includes(day.value)}
                          onCheckedChange={() => toggleDay(day.value)}
                        />
                        <span className="text-sm">{day.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {editDoctor ? "Update" : "Add Doctor"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate Doctor</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to deactivate this doctor? They will no longer appear in active
              doctor lists but their past records will be preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}