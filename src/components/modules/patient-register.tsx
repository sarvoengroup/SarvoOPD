"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { format } from "date-fns"
import {
  UserPlus,
  Loader2,
  Printer,
  Eye,
  RotateCcw,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { useAppStore } from "@/lib/store"
import { toast } from "sonner"

const patientSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  age: z.coerce.number().min(0).max(150).optional().or(z.literal("")),
  dateOfBirth: z.date().optional().nullable(),
  gender: z.enum(["Male", "Female", "Other"], {
    required_error: "Please select a gender",
  }),
  mobileNumber: z
    .string()
    .min(10, "Mobile number must be at least 10 digits")
    .max(15, "Mobile number too long"),
  address: z.string().optional().or(z.literal("")),
  bloodGroup: z.string().optional(),
  aadhaarNumber: z.string().optional().or(z.literal("")),
  emergencyContactName: z.string().optional().or(z.literal("")),
  emergencyContactNumber: z.string().optional().or(z.literal("")),
})

type PatientFormValues = z.infer<typeof patientSchema>

interface NextUhidResponse {
  nextUhid: string
  nextOpdNumber: string
}

export function PatientRegisterPage() {
  const navigate = useAppStore((s) => s.navigate)
  const queryClient = useQueryClient()
  const [registeredId, setRegisteredId] = useState<string | null>(null)
  const [registeredUhid, setRegisteredUhid] = useState<string>("")
  const [dobOpen, setDobOpen] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)

  const { data: uhidData } = useQuery<NextUhidResponse>({
    queryKey: ["next-uhid"],
    queryFn: () => fetch("/api/patients?nextUhid=true").then((r) => r.json()),
  })

  const form = useForm<PatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      name: "",
      age: "",
      dateOfBirth: null,
      gender: undefined,
      mobileNumber: "",
      address: "",
      bloodGroup: "",
      aadhaarNumber: "",
      emergencyContactName: "",
      emergencyContactNumber: "",
    },
  })

  const registerMutation = useMutation({
    mutationFn: async (values: PatientFormValues) => {
      const payload: Record<string, unknown> = {
        name: values.name,
        gender: values.gender,
        mobileNumber: values.mobileNumber,
      }
      if (values.age !== undefined && values.age !== "") payload.age = Number(values.age)
      if (values.dateOfBirth) payload.dateOfBirth = values.dateOfBirth.toISOString()
      if (values.address) payload.address = values.address
      if (values.bloodGroup) payload.bloodGroup = values.bloodGroup
      if (values.aadhaarNumber) payload.aadhaarNumber = values.aadhaarNumber
      if (values.emergencyContactName) payload.emergencyContactName = values.emergencyContactName
      if (values.emergencyContactNumber) payload.emergencyContactNumber = values.emergencyContactNumber

      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        if (res.status === 409) {
          throw new Error(
            "A patient with this mobile number already exists. Please search for the existing patient."
          )
        }
        throw new Error(data.error || "Registration failed")
      }
      return data
    },
    onSuccess: (data) => {
      setRegisteredId(data.id)
      setRegisteredUhid(data.uhid || "")
      setShowSuccess(true)
      toast.success("Patient registered successfully!", {
        description: `UHID: ${data.uhid || registeredId}`,
      })
      queryClient.invalidateQueries({ queryKey: ["patients"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
      queryClient.invalidateQueries({ queryKey: ["next-uhid"] })
    },
    onError: (error) => {
      toast.error(error.message)
    },
  })

  const handlePrintCard = () => {
    if (!registeredId) return
    const printWindow = window.open("", "_blank", "width=400,height=600")
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head><title>OPD Card - ${registeredUhid}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .card { border: 2px solid #000; padding: 20px; max-width: 350px; margin: 0 auto; }
            h2 { text-align: center; margin: 0 0 15px; }
            .row { display: flex; justify-content: space-between; margin: 8px 0; font-size: 14px; }
            .label { font-weight: bold; }
            .divider { border-top: 1px dashed #ccc; margin: 12px 0; }
            .footer { text-align: center; font-size: 11px; color: #666; margin-top: 20px; }
          </style></head>
          <body>
            <div class="card">
              <h2>OPD Registration Card</h2>
              <div class="divider"></div>
              <div class="row"><span class="label">UHID:</span><span>${registeredUhid}</span></div>
              <div class="row"><span class="label">Name:</span><span>${form.getValues("name")}</span></div>
              <div class="row"><span class="label">Gender:</span><span>${form.getValues("gender")}</span></div>
              <div class="row"><span class="label">Age:</span><span>${form.getValues("age") || "N/A"} years</span></div>
              <div class="row"><span class="label">Mobile:</span><span>${form.getValues("mobileNumber")}</span></div>
              ${form.getValues("bloodGroup") ? `<div class="row"><span class="label">Blood Group:</span><span>${form.getValues("bloodGroup")}</span></div>` : ""}
              <div class="divider"></div>
              <div class="row"><span class="label">Date:</span><span>${format(new Date(), "dd/MM/yyyy")}</span></div>
            </div>
            <div class="footer">OPD Management System</div>
          </body>
        </html>
      `)
      printWindow.document.close()
      printWindow.print()
    }
  }

  const handleReset = () => {
    form.reset()
    setRegisteredId(null)
    setRegisteredUhid("")
    setShowSuccess(false)
  }

  if (showSuccess && registeredId) {
    return (
      <div className="space-y-6 max-w-lg mx-auto">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Registration Successful</h1>
          <p className="text-sm text-muted-foreground">
            Patient has been registered successfully
          </p>
        </div>

        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="text-center space-y-2">
              <div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center">
                <UserPlus className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h2 className="text-xl font-semibold">
                {form.getValues("name")}
              </h2>
              <p className="text-sm text-muted-foreground">
                UHID: <span className="font-mono font-semibold">{registeredUhid}</span>
              </p>
            </div>

            <div className="border-t pt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gender</span>
                <span className="font-medium">{form.getValues("gender")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Age</span>
                <span className="font-medium">{form.getValues("age") || "N/A"} years</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Mobile</span>
                <span className="font-medium">{form.getValues("mobileNumber")}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button
                className="flex-1"
                onClick={() =>
                  navigate("patient-detail", { id: registeredId })
                }
              >
                <Eye className="w-4 h-4" />
                View Patient
              </Button>
              <Button variant="outline" className="flex-1" onClick={handlePrintCard}>
                <Printer className="w-4 h-4" />
                Print OPD Card
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  handleReset()
                }}
              >
                <RotateCcw className="w-4 h-4" />
                Register Another
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Register Patient</h1>
        <p className="text-sm text-muted-foreground">
          Add a new patient to the system
        </p>
      </div>

      {/* Pre-assigned IDs preview */}
      {(uhidData?.nextUhid || uhidData?.nextOpdNumber) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="py-4">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground mb-1">Next UHID</p>
              <p className="font-mono text-lg font-semibold">{uhidData.nextUhid || "—"}</p>
            </CardContent>
          </Card>
          <Card className="py-4">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground mb-1">Next OPD No.</p>
              <p className="font-mono text-lg font-semibold">{uhidData.nextOpdNumber || "—"}</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Patient Information</CardTitle>
          <CardDescription>
            Fill in the patient details below. Fields marked with * are required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((v) => registerMutation.mutate(v))}
              className="space-y-6"
            >
              {/* Name + Mobile */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Full name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="mobileNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mobile Number *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="10-digit mobile number"
                          maxLength={15}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Age + DOB */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="age"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Age</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="Age in years"
                          min={0}
                          max={150}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dateOfBirth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date of Birth</FormLabel>
                      <Popover open={dobOpen} onOpenChange={setDobOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              type="button"
                              variant="outline"
                              className="w-full justify-start text-left font-normal"
                            >
                              {field.value
                                ? format(field.value, "dd/MM/yyyy")
                                : "Select date"}
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value ?? undefined}
                            onSelect={(d) => {
                              field.onChange(d ?? null)
                              setDobOpen(false)
                            }}
                            defaultMonth={field.value ?? undefined}
                            captionLayout="dropdown"
                            fromYear={1940}
                            toYear={new Date().getFullYear()}
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Gender */}
              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Gender *</FormLabel>
                    <FormControl>
                      <RadioGroup
                        value={field.value}
                        onValueChange={field.onChange}
                        className="flex flex-wrap gap-4"
                      >
                        {["Male", "Female", "Other"].map((g) => (
                          <div key={g} className="flex items-center gap-2">
                            <RadioGroupItem value={g} id={`gender-${g}`} />
                            <Label htmlFor={`gender-${g}`} className="cursor-pointer font-normal">
                              {g}
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Address */}
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Full address"
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Blood Group */}
              <FormField
                control={form.control}
                name="bloodGroup"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Blood Group</FormLabel>
                    <Select
                      value={field.value || "none"}
                      onValueChange={(v) => field.onChange(v === "none" ? "" : v)}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full sm:w-48">
                          <SelectValue placeholder="Select blood group" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">Select blood group</SelectItem>
                        {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map(
                          (bg) => (
                            <SelectItem key={bg} value={bg}>
                              {bg}
                            </SelectItem>
                          )
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Aadhaar Number */}
              <FormField
                control={form.control}
                name="aadhaarNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Aadhaar Number</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="12-digit Aadhaar number"
                        maxLength={12}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Emergency Contacts */}
              <div className="border-t pt-4 space-y-4">
                <p className="text-sm font-medium text-muted-foreground">
                  Emergency Contact Details
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="emergencyContactName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Emergency Contact Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Contact person name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="emergencyContactNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Emergency Contact Number</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Contact number"
                            maxLength={15}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Submit */}
              <div className="flex gap-3 pt-2">
                <Button
                  type="submit"
                  disabled={registerMutation.isPending}
                >
                  {registerMutation.isPending && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  <UserPlus className="w-4 h-4" />
                  Register Patient
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleReset}
                >
                  Reset
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}