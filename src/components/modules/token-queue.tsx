"use client"

import { useState, useEffect, useCallback } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { format } from "date-fns"
import {
  SkipForward, UserCheck, RotateCcw, ListOrdered, Loader2,
  Clock, Stethoscope, Users, CheckCircle2, AlertCircle,
} from "lucide-react"
import { useAppStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface Doctor {
  id: string
  name: string
}

interface Patient {
  id: string
  uhid: string
  name: string
  age: number | null
  gender: string
  mobileNumber: string | null
}

interface TokenVisit {
  id: string
  tokenNumber: number | null
  opdNumber: string
  status: string
  chiefComplaint: string | null
  visitDate: string
  patient: Patient
  doctor: Doctor
}

interface TokenData {
  all: TokenVisit[]
  waiting: TokenVisit[]
  inConsultation: TokenVisit[]
  completed: TokenVisit[]
  current: TokenVisit | null
}

// Simple polling hook
function usePolling(queryKey: string[], queryFn: () => Promise<TokenData>, enabled: boolean, interval = 5000) {
  const query = useQuery({
    queryKey,
    queryFn,
    enabled,
    refetchInterval: enabled ? interval : false,
  })
  return query
}

export function TokenQueuePage() {
  const queryClient = useQueryClient()
  const triggerRefresh = useAppStore((s) => s.triggerRefresh)
  const [doctorFilter, setDoctorFilter] = useState<string>("")

  // Fetch doctors
  const { data: doctors } = useQuery<Doctor[]>({
    queryKey: ["doctors-active"],
    queryFn: async () => {
      const res = await fetch("/api/doctors")
      if (!res.ok) throw new Error("Failed to fetch")
      return res.json()
    },
  })

  // Set first doctor as default filter using useMemo
  const effectiveDoctorFilter = doctorFilter || (doctors?.length ? doctors[0].id : null)

  // Fetch tokens with polling
  const { data: tokenData, isLoading } = usePolling(
    ["tokens", effectiveDoctorFilter],
    async () => {
      const params = new URLSearchParams()
      if (effectiveDoctorFilter) params.set("doctorId", effectiveDoctorFilter)
      const res = await fetch(`/api/tokens?${params}`)
      if (!res.ok) throw new Error("Failed to fetch")
      return res.json()
    },
    !!effectiveDoctorFilter
  )

  // Token action mutation
  const tokenMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: string }) => {
      const res = await fetch(`/api/tokens/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })
      if (!res.ok) throw new Error("Failed to perform action")
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tokens"] })
      queryClient.invalidateQueries({ queryKey: ["opd-visits"] })
      triggerRefresh()
    },
    onError: () => toast.error("Action failed"),
  })

  const handleCallNext = useCallback(() => {
    const waitingList = tokenData?.waiting
    if (!waitingList?.length) {
      toast.info("No patients waiting")
      return
    }

    // If someone is currently in consultation, skip them back to waiting first
    const inConsult = tokenData?.inConsultation
    if (inConsult?.length) {
      const current = inConsult[0]
      tokenMutation.mutate(
        { id: current.id, action: "recall" },
        {
          onSuccess: () => {
            // Then call the next one
            const next = waitingList[0]
            if (next) {
              setTimeout(() => {
                tokenMutation.mutate({ id: next.id, action: "start" })
                toast.success(`Token #${next.tokenNumber} called`)
              }, 200)
            }
          },
        }
      )
    } else {
      const next = waitingList[0]
      if (next) {
        tokenMutation.mutate({ id: next.id, action: "start" })
        toast.success(`Token #${next.tokenNumber} called`)
      }
    }
  }, [tokenData, tokenMutation])

  const handleSkip = useCallback(
    (visit: TokenVisit) => {
      tokenMutation.mutate(
        { id: visit.id, action: "recall" },
        {
          onSuccess: () => {
            // Call next if available
            const nextWaiting = tokenData?.waiting.filter((v) => v.id !== visit.id)
            if (nextWaiting?.length) {
              setTimeout(() => {
                tokenMutation.mutate({ id: nextWaiting[0].id, action: "start" })
                toast.success(`Token #${nextWaiting[0].tokenNumber} called`)
              }, 200)
            }
          },
        }
      )
    },
    [tokenData, tokenMutation]
  )

  const handleComplete = useCallback(
    (visit: TokenVisit) => {
      tokenMutation.mutate(
        { id: visit.id, action: "complete" },
        {
          onSuccess: () => {
            toast.success("Consultation completed")
            // Auto-call next
            const remainingWaiting = tokenData?.waiting
            if (remainingWaiting?.length) {
              setTimeout(() => {
                tokenMutation.mutate({ id: remainingWaiting[0].id, action: "start" })
                toast.success(`Token #${remainingWaiting[0].tokenNumber} called`)
              }, 200)
            }
          },
        }
      )
    },
    [tokenData, tokenMutation]
  )

  const handleRecall = useCallback(
    (visit: TokenVisit) => {
      tokenMutation.mutate({ id: visit.id, action: "recall" })
      toast.info("Patient recalled to consultation")
    },
    [tokenMutation]
  )

  const waiting = tokenData?.waiting || []
  const inConsultation = tokenData?.inConsultation || []
  const completed = tokenData?.completed || []
  const currentPatient = inConsultation[0] || null

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Token Queue</h1>
          <p className="text-muted-foreground text-sm">Manage patient flow and consultations</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={doctorFilter} onValueChange={setDoctorFilter}>
            <SelectTrigger className="w-full sm:w-[220px]">
              <Stethoscope className="h-4 w-4 mr-2 text-muted-foreground" />
              <SelectValue placeholder="Select doctor" />
            </SelectTrigger>
            <SelectContent>
              {doctors?.map((doc) => (
                <SelectItem key={doc.id} value={doc.id}>
                  {doc.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            onClick={handleCallNext}
            disabled={!waiting.length || tokenMutation.isPending}
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <UserCheck className="h-4 w-4 mr-2" />
            Call Next
          </Button>
        </div>
      </div>

      {!effectiveDoctorFilter ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <p className="text-sm">Select a doctor to view the token queue</p>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-5 w-32" />
              </CardHeader>
              <CardContent className="space-y-3">
                {[1, 2, 3].map((j) => (
                  <Skeleton key={j} className="h-16 w-full" />
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Currently Consulting */}
          <Card className="border-2 border-primary/20">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Stethoscope className="h-4 w-4 text-primary" />
                  Currently Consulting
                </CardTitle>
                <Badge variant="secondary" className="text-xs">
                  {inConsultation.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {!currentPatient ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <AlertCircle className="h-8 w-8 mb-2 opacity-40" />
                  <p className="text-sm">No patient in consultation</p>
                  {waiting.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={handleCallNext}
                    >
                      <UserCheck className="h-4 w-4 mr-2" />
                      Call Next Patient
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {inConsultation.map((visit) => (
                    <div
                      key={visit.id}
                      className="p-3 bg-primary/5 rounded-lg border border-primary/10"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-primary text-lg">
                              #{visit.tokenNumber}
                            </span>
                            <Badge className="bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/30 dark:text-sky-300 dark:border-sky-800">
                              Consulting
                            </Badge>
                          </div>
                          <p className="font-semibold mt-1">{visit.patient.name}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                            <span>{visit.patient.uhid}</span>
                            {visit.patient.age && <span>· {visit.patient.age}y</span>}
                            <span>· {visit.patient.gender}</span>
                          </div>
                          {visit.chiefComplaint && (
                            <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">
                              {visit.chiefComplaint}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-3">
                        <Button
                          size="sm"
                          className="flex-1 h-8 bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={() => handleComplete(visit)}
                          disabled={tokenMutation.isPending}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                          Complete
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8"
                          onClick={() => handleSkip(visit)}
                          disabled={tokenMutation.isPending}
                        >
                          <SkipForward className="h-3.5 w-3.5 mr-1" />
                          Skip
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Waiting Queue */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Clock className="h-4 w-4 text-yellow-600" />
                  Waiting
                </CardTitle>
                <Badge variant="secondary" className="text-xs">
                  {waiting.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {!waiting.length ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <Users className="h-8 w-8 mb-2 opacity-40" />
                  <p className="text-sm">No patients waiting</p>
                </div>
              ) : (
                <ScrollArea className="max-h-[60vh]">
                  <div className="space-y-2">
                    {waiting.map((visit) => (
                      <div
                        key={visit.id}
                        className="p-3 bg-yellow-50 dark:bg-yellow-950/20 rounded-lg border border-yellow-200 dark:border-yellow-800/50"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-bold text-yellow-700 dark:text-yellow-400 text-lg min-w-[40px]">
                              #{visit.tokenNumber}
                            </span>
                            <div>
                              <p className="font-medium text-sm">{visit.patient.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {visit.patient.uhid}
                                {visit.patient.age && ` · ${visit.patient.age}y`}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            {!currentPatient && visit === waiting[0] && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs border-primary text-primary hover:bg-primary/10"
                                onClick={() => {
                                  tokenMutation.mutate(
                                    { id: visit.id, action: "start" },
                                    { onSuccess: () => toast.success(`Token #${visit.tokenNumber} called`) }
                                  )
                                }}
                                disabled={tokenMutation.isPending}
                              >
                                Call
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => handleSkip(visit)}
                              disabled={tokenMutation.isPending}
                            >
                              <SkipForward className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                        {visit.chiefComplaint && (
                          <p className="text-xs text-muted-foreground mt-1.5 line-clamp-1 pl-[52px]">
                            {visit.chiefComplaint}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>

          {/* Completed */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Completed
                </CardTitle>
                <Badge variant="secondary" className="text-xs">
                  {completed.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {!completed.length ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <ListOrdered className="h-8 w-8 mb-2 opacity-40" />
                  <p className="text-sm">No completed consultations yet</p>
                </div>
              ) : (
                <ScrollArea className="max-h-[60vh]">
                  <div className="space-y-2">
                    {completed.map((visit) => (
                      <div
                        key={visit.id}
                        className="p-3 bg-emerald-50 dark:bg-emerald-950/20 rounded-lg border border-emerald-200 dark:border-emerald-800/50"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 text-lg min-w-[40px]">
                              #{visit.tokenNumber}
                            </span>
                            <div>
                              <p className="font-medium text-sm">{visit.patient.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {visit.patient.uhid}
                                {visit.patient.age && ` · ${visit.patient.age}y`}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() => handleRecall(visit)}
                            disabled={tokenMutation.isPending}
                          >
                            <RotateCcw className="h-3.5 w-3.5 mr-1" />
                            Recall
                          </Button>
                        </div>
                        {visit.chiefComplaint && (
                          <p className="text-xs text-muted-foreground mt-1.5 line-clamp-1 pl-[52px]">
                            {visit.chiefComplaint}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}