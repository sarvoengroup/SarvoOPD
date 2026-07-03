"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { format } from "date-fns"
import {
  UserCog, Plus, Pencil, Ban, Shield, Stethoscope,
  HeadphonesIcon, CheckCircle2, XCircle, KeyRound
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"

interface Doctor {
  id: string
  name: string
  qualification?: string
  department?: { id: string; name: string } | null
}

interface User {
  id: string
  username: string
  name: string
  role: string
  isActive: boolean
  doctorId?: string | null
  doctor?: Doctor | null
  createdAt: string
  updatedAt: string
}

const roleConfig: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  super_admin: {
    label: "Super Admin",
    icon: Shield,
    className: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  },
  receptionist: {
    label: "Receptionist",
    icon: HeadphonesIcon,
    className: "bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-400",
  },
  doctor: {
    label: "Doctor",
    icon: Stethoscope,
    className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
}

export function UserManagementPage() {
  const queryClient = useQueryClient()

  // Fetch users
  const { data: users, isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await fetch("/api/users")
      if (!res.ok) throw new Error("Failed to fetch users")
      return res.json() as Promise<User[]>
    },
  })

  // Fetch doctors
  const { data: doctors } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => {
      const res = await fetch("/api/doctors")
      if (!res.ok) throw new Error("Failed to fetch doctors")
      return res.json() as Promise<Doctor[]>
    },
  })

  // Dialog state
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [showEditDialog, setShowEditDialog] = useState(false)

  // Add user form
  const [formUsername, setFormUsername] = useState("")
  const [formPassword, setFormPassword] = useState("")
  const [formName, setFormName] = useState("")
  const [formRole, setFormRole] = useState("receptionist")
  const [formDoctorId, setFormDoctorId] = useState("")

  // Edit user form
  const [editName, setEditName] = useState("")
  const [editRole, setEditRole] = useState("")
  const [editDoctorId, setEditDoctorId] = useState("")
  const [editPassword, setEditPassword] = useState("")
  const [showResetPassword, setShowResetPassword] = useState(false)

  // Create user mutation
  const createUserMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: formUsername,
          password: formPassword,
          name: formName,
          role: formRole,
          doctorId: formRole === "doctor" ? formDoctorId : undefined,
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to create user")
      }
      return res.json()
    },
    onSuccess: () => {
      toast.success("User created successfully")
      queryClient.invalidateQueries({ queryKey: ["users"] })
      closeAddDialog()
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to create user")
    },
  })

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async () => {
      if (!editingUser) throw new Error("No user selected")
      const body: Record<string, string> = { name: editName, role: editRole }
      if (editRole === "doctor") body.doctorId = editDoctorId
      else body.doctorId = ""
      if (editPassword) body.password = editPassword

      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to update user")
      }
      return res.json()
    },
    onSuccess: () => {
      toast.success("User updated successfully")
      queryClient.invalidateQueries({ queryKey: ["users"] })
      closeEditDialog()
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to update user")
    },
  })

  // Deactivate user mutation
  const deactivateUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await fetch(`/api/users/${userId}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to deactivate user")
      return res.json()
    },
    onSuccess: () => {
      toast.success("User deactivated successfully")
      queryClient.invalidateQueries({ queryKey: ["users"] })
    },
    onError: () => {
      toast.error("Failed to deactivate user")
    },
  })

  const openAddDialog = () => {
    setFormUsername("")
    setFormPassword("")
    setFormName("")
    setFormRole("receptionist")
    setFormDoctorId("")
    setShowAddDialog(true)
  }

  const closeAddDialog = () => {
    setShowAddDialog(false)
    setFormUsername("")
    setFormPassword("")
    setFormName("")
    setFormRole("receptionist")
    setFormDoctorId("")
  }

  const openEditDialog = (user: User) => {
    setEditingUser(user)
    setEditName(user.name)
    setEditRole(user.role)
    setEditDoctorId(user.doctorId || "")
    setEditPassword("")
    setShowResetPassword(false)
    setShowEditDialog(true)
  }

  const closeEditDialog = () => {
    setShowEditDialog(false)
    setEditingUser(null)
    setEditName("")
    setEditRole("")
    setEditDoctorId("")
    setEditPassword("")
    setShowResetPassword(false)
  }

  const handleCreateUser = () => {
    if (!formUsername.trim()) { toast.error("Username is required"); return }
    if (!formPassword.trim()) { toast.error("Password is required"); return }
    if (!formName.trim()) { toast.error("Name is required"); return }
    if (formRole === "doctor" && !formDoctorId) { toast.error("Please select a doctor"); return }
    createUserMutation.mutate()
  }

  const handleUpdateUser = () => {
    if (!editName.trim()) { toast.error("Name is required"); return }
    if (editRole === "doctor" && !editDoctorId) { toast.error("Please select a doctor"); return }
    if (showResetPassword && !editPassword.trim()) { toast.error("Password is required"); return }
    updateUserMutation.mutate()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground">Manage system users and their roles</p>
        </div>
        <Button onClick={openAddDialog}>
          <Plus className="w-4 h-4 mr-2" />
          Add User
        </Button>
      </div>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">System Users</CardTitle>
          <CardDescription>{users?.length || 0} users registered</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : !users || users.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <UserCog className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p>No users found. Click &quot;Add User&quot; to create one.</p>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Username</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="hidden sm:table-cell">Status</TableHead>
                    <TableHead className="hidden md:table-cell">Linked Doctor</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => {
                    const rc = roleConfig[user.role] || roleConfig.receptionist
                    const RoleIcon = rc.icon
                    return (
                      <TableRow key={user.id} className={!user.isActive ? "opacity-60" : ""}>
                        <TableCell className="font-mono text-sm">{user.username}</TableCell>
                        <TableCell className="font-medium text-sm">{user.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={rc.className}>
                            <RoleIcon className="w-3 h-3 mr-1" />
                            {rc.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          {user.isActive ? (
                            <Badge variant="outline" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                              <XCircle className="w-3 h-3 mr-1" />
                              Inactive
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                          {user.doctor?.name || (
                            user.role === "doctor" ? <span className="text-amber-600">Not linked</span> : "-"
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditDialog(user)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            {user.isActive && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                                    <Ban className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Deactivate User</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to deactivate &quot;{user.name}&quot;? They will no longer be able to log in.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => deactivateUserMutation.mutate(user.id)}
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    >
                                      Deactivate
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add User Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New User</DialogTitle>
            <DialogDescription>Create a new system user with a role and access level.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="add-username">Username <span className="text-destructive">*</span></Label>
              <Input
                id="add-username"
                placeholder="Enter username"
                value={formUsername}
                onChange={(e) => setFormUsername(e.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-password">Password <span className="text-destructive">*</span></Label>
              <Input
                id="add-password"
                type="password"
                placeholder="Enter password"
                value={formPassword}
                onChange={(e) => setFormPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-name">Name <span className="text-destructive">*</span></Label>
              <Input
                id="add-name"
                placeholder="Enter full name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select value={formRole} onValueChange={(v) => { setFormRole(v); setFormDoctorId("") }}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="super_admin">Super Admin</SelectItem>
                  <SelectItem value="receptionist">Receptionist</SelectItem>
                  <SelectItem value="doctor">Doctor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {formRole === "doctor" && (
              <div className="space-y-2">
                <Label>Link to Doctor <span className="text-destructive">*</span></Label>
                <Select value={formDoctorId} onValueChange={setFormDoctorId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a doctor" />
                  </SelectTrigger>
                  <SelectContent>
                    {doctors?.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name} {d.qualification ? `(${d.qualification})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={closeAddDialog}>Cancel</Button>
            <Button
              onClick={handleCreateUser}
              disabled={createUserMutation.isPending}
            >
              {createUserMutation.isPending ? (
                <div className="animate-spin h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full mr-2" />
              ) : (
                <Plus className="w-4 h-4 mr-2" />
              )}
              Create User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>Update user details for &quot;{editingUser?.username}&quot;</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="edit-username">Username</Label>
              <Input
                id="edit-username"
                value={editingUser?.username || ""}
                disabled
                className="bg-muted"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-name">Name <span className="text-destructive">*</span></Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select value={editRole} onValueChange={(v) => { setEditRole(v); setEditDoctorId("") }}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="super_admin">Super Admin</SelectItem>
                  <SelectItem value="receptionist">Receptionist</SelectItem>
                  <SelectItem value="doctor">Doctor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {editRole === "doctor" && (
              <div className="space-y-2">
                <Label>Link to Doctor</Label>
                <Select value={editDoctorId} onValueChange={setEditDoctorId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a doctor" />
                  </SelectTrigger>
                  <SelectContent>
                    {doctors?.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name} {d.qualification ? `(${d.qualification})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Reset Password */}
            <Separator className="my-2" />
            {!showResetPassword ? (
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setShowResetPassword(true)}
              >
                <KeyRound className="w-4 h-4 mr-2" />
                Reset Password
              </Button>
            ) : (
              <div className="space-y-2 p-3 rounded-lg border bg-amber-50 dark:bg-amber-950/20">
                <Label htmlFor="edit-password" className="text-amber-800 dark:text-amber-300">
                  New Password <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="edit-password"
                  type="password"
                  placeholder="Enter new password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  autoComplete="new-password"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs"
                  onClick={() => { setShowResetPassword(false); setEditPassword("") }}
                >
                  Cancel reset
                </Button>
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={closeEditDialog}>Cancel</Button>
            <Button
              onClick={handleUpdateUser}
              disabled={updateUserMutation.isPending}
            >
              {updateUserMutation.isPending ? (
                <div className="animate-spin h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full mr-2" />
              ) : (
                <Pencil className="w-4 h-4 mr-2" />
              )}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}