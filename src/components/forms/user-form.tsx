"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Role } from "@prisma/client"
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

interface UserFormProps {
  mode: "create" | "edit"
  defaultValues?: Partial<CreateUserFormData>
  availableRoles: Role[]
  onSubmit: (data: CreateUserFormData | UpdateUserFormData) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

export function UserForm({
  mode,
  defaultValues = {},
  availableRoles,
  onSubmit,
  onCancel,
  isLoading = false,
}: UserFormProps) {
  const schema = mode === "create" ? createUserSchema : updateUserSchema

  const form = useForm<CreateUserFormData | UpdateUserFormData>({
    resolver: zodResolver(schema),
    defaultValues: mode === "create"
      ? {
          name: defaultValues.name || "",
          email: defaultValues.email || "",
          role: defaultValues.role || Role.SALES_REP,
          isActive: defaultValues.isActive ?? true,
        }
      : defaultValues
  })

  const handleSubmit = async (data: CreateUserFormData | UpdateUserFormData) => {
    await onSubmit(data)
  }

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          {...form.register("name")}
          placeholder="Enter full name"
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

      <div className="flex justify-end space-x-2 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isLoading}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Saving..." : mode === "create" ? "Create User" : "Save Changes"}
        </Button>
      </div>
    </form>
  )
}