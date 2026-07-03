"use client"

import { useEffect, useState, useCallback } from "react"
import { useAppStore } from "@/lib/store"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Search, User, Phone, Hash } from "lucide-react"
import { useRouter } from "next/navigation"

interface PatientResult {
  id: string
  uhid: string
  name: string
  age?: number
  gender: string
  mobileNumber?: string
}

export function GlobalSearchDialog() {
  const searchOpen = useAppStore((s) => s.searchOpen)
  const setSearchOpen = useAppStore((s) => s.setSearchOpen)
  const navigate = useAppStore((s) => s.navigate)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<PatientResult[]>([])
  const [loading, setLoading] = useState(false)

  const doSearch = useCallback(async (q: string) => {
    if (q.length < 1) {
      setResults([])
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
      if (res.ok) {
        const data = await res.json()
        setResults(data)
      }
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => doSearch(query), 300)
    return () => clearTimeout(timer)
  }, [query, doSearch])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault()
        setSearchOpen(!searchOpen)
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [searchOpen, setSearchOpen])

  const selectPatient = (patient: PatientResult) => {
    navigate("patient-detail", { id: patient.id })
    setSearchOpen(false)
    setQuery("")
  }

  return (
    <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
      <DialogContent className="sm:max-w-lg p-0 gap-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Search Patients</DialogTitle>
        </DialogHeader>
        <div className="flex items-center border-b px-3">
          <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          <Input
            placeholder="Search by name, UHID, or mobile number..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="border-0 focus-visible:ring-0 h-12"
            autoFocus
          />
        </div>
        <div className="max-h-96 overflow-y-auto">
          {query.length > 0 && results.length === 0 && !loading && (
            <div className="p-6 text-center text-sm text-muted-foreground">No patients found</div>
          )}
          {results.map((patient) => (
            <button
              key={patient.id}
              className="w-full flex items-center gap-3 px-3 py-3 hover:bg-accent text-left transition-colors"
              onClick={() => selectPatient(patient)}
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary">
                <User className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{patient.name}</p>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Hash className="w-3 h-3" />{patient.uhid}</span>
                  {patient.age && <span>{patient.age}y, {patient.gender}</span>}
                  {patient.mobileNumber && (
                    <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{patient.mobileNumber}</span>
                  )}
                </div>
              </div>
            </button>
          ))}
          {loading && (
            <div className="p-4 text-center text-sm text-muted-foreground">Searching...</div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}