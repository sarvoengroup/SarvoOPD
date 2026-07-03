"use client"

import { useState } from "react"
import { useAppStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Activity } from "lucide-react"

export function LoginScreen() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const login = useAppStore((s) => s.login)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username || !password) {
      toast.error("Please enter username and password")
      return
    }
    setLoading(true)
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Login failed")
        return
      }
      login(data)
      toast.success(`Welcome, ${data.name}!`)
    } catch {
      toast.error("Network error. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto flex items-center justify-center w-14 h-14 rounded-xl bg-primary text-primary-foreground">
            <Activity className="w-7 h-7" />
          </div>
          <CardTitle className="text-2xl font-bold">OPD Management</CardTitle>
          <CardDescription>Sign in to your account to continue</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>
          <div className="mt-6 pt-4 border-t">
            <p className="text-xs text-muted-foreground text-center mb-2">Demo Credentials</p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-2 bg-muted rounded text-center">
                <p className="font-medium">Admin</p>
                <p className="text-muted-foreground">admin / admin123</p>
              </div>
              <div className="p-2 bg-muted rounded text-center">
                <p className="font-medium">Reception</p>
                <p className="text-muted-foreground">reception / reception123</p>
              </div>
              <div className="p-2 bg-muted rounded text-center">
                <p className="font-medium">Doctor</p>
                <p className="text-muted-foreground">doctor / doctor123</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}