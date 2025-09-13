"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Role } from "@prisma/client"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { getRoleName } from "@/lib/permissions"
import {
  createUserSchema,
  updateUserSchema,
  type CreateUserFormData,
  type UpdateUserFormData,
} from "@/lib/validations"
import type { User } from "./columns"

interface UserEditDialogProps {
  user: User | null
  mode: "create" | "edit"
  open: boolean
  onOpenChange: (open: boolean) => void
  onUserUpdated: (userData: User | { user: User, temporaryPassword?: string }) => void
  availableRoles: Role[]
}

export function UserEditDialog({
  user,
  mode,
  open,
  onOpenChange,
  onUserUpdated,
  availableRoles,
}: UserEditDialogProps) {
  const [isLoading, setIsLoading] = useState(false)

  const schema = mode === "create" ? createUserSchema : updateUserSchema
  type FormData = typeof mode extends "create" ? CreateUserFormData : UpdateUserFormData

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: mode === "create"
      ? {
          name: "",
          email: "",
          role: Role.SALES_REP,
          isActive: true,
        } as FormData
      : {
          name: user?.name || "",
          email: user?.email || "",
          role: user?.role || Role.SALES_REP,
          isActive: user?.isActive ?? true,
        } as FormData
  })

  // Reset form when user or mode changes
  useEffect(() => {
    if (mode === "create") {
      form.reset({
        name: "",
        email: "",
        role: Role.SALES_REP,
        isActive: true,
      } as FormData)
    } else if (user) {
      form.reset({
        name: user.name || "",
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      } as FormData)
    }
  }, [user, mode, form])

  const onSubmit = async (data: FormData) => {
    setIsLoading(true)

    try {
      if (mode === "create") {
        const response = await fetch("/api/users", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || "Failed to create user")
        }

        onUserUpdated(result.data)
        onOpenChange(false)
      } else {
        if (!user) return

        const response = await fetch(`/api/users/${user.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || "Failed to update user")
        }

        onUserUpdated(result.data)
        onOpenChange(false)
      }
    } catch (error) {
      console.error(`Error ${mode}ing user:`, error)
      toast.error(error instanceof Error ? error.message : `Failed to ${mode} user`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    form.reset()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Create User" : "Edit User"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Create a new user account for your organization."
              : "Make changes to the user account. Click save when you're done."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              {...form.register("name")}
              placeholder="Enter user name"
              disabled={isLoading}
            />
            {form.formState.errors.name && (
              <p className="text-sm text-red-600">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              {...form.register("email")}
              placeholder="Enter email address"
              disabled={isLoading}
            />
            {form.formState.errors.email && (
              <p className="text-sm text-red-600">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <Select
              value={form.watch("role")}
              onValueChange={(value) => form.setValue("role", value as Role)}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                {availableRoles.map((role) => (
                  <SelectItem key={role} value={role}>
                    {getRoleName(role)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.role && (
              <p className="text-sm text-red-600">
                {form.formState.errors.role.message}
              </p>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="isActive"
              checked={form.watch("isActive")}
              onCheckedChange={(checked) => form.setValue("isActive", checked)}
              disabled={isLoading}
            />
            <Label htmlFor="isActive">Active user</Label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Saving..." : mode === "create" ? "Create User" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}