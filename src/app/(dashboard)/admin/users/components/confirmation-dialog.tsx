"use client"

import { useState } from "react"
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
import { AlertTriangle } from "lucide-react"
import type { User } from "./columns"

interface ConfirmationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: User | null
  action: "delete" | "deactivate" | "activate"
  onConfirm: (user: User) => Promise<void>
}

const actionConfig = {
  delete: {
    title: "Delete User",
    description: "Are you sure you want to delete this user? This action cannot be undone and will permanently remove the user and all associated data.",
    confirmText: "Delete User",
    confirmVariant: "destructive" as const,
    icon: <AlertTriangle className="h-6 w-6 text-red-600" />,
  },
  deactivate: {
    title: "Deactivate User",
    description: "Are you sure you want to deactivate this user? They will no longer be able to access the system, but their data will be preserved.",
    confirmText: "Deactivate User",
    confirmVariant: "destructive" as const,
    icon: <AlertTriangle className="h-6 w-6 text-orange-600" />,
  },
  activate: {
    title: "Activate User",
    description: "Are you sure you want to activate this user? They will regain access to the system.",
    confirmText: "Activate User",
    confirmVariant: "default" as const,
    icon: <AlertTriangle className="h-6 w-6 text-green-600" />,
  },
}

export function ConfirmationDialog({
  open,
  onOpenChange,
  user,
  action,
  onConfirm,
}: ConfirmationDialogProps) {
  const [isLoading, setIsLoading] = useState(false)

  if (!user) return null

  const config = actionConfig[action]

  const handleConfirm = async () => {
    setIsLoading(true)
    try {
      await onConfirm(user)
      onOpenChange(false)
    } catch (error) {
      // Error handling is done in the parent component
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            {config.icon}
            <div>
              <DialogTitle>{config.title}</DialogTitle>
            </div>
          </div>
          <DialogDescription className="pt-2">
            {config.description}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <div className="space-y-2">
            <p className="text-sm text-gray-600">
              <strong>User:</strong> {user.name || "No name"} ({user.email})
            </p>
            <p className="text-sm text-gray-600">
              <strong>Role:</strong> {user.role}
            </p>
            <p className="text-sm text-gray-600">
              <strong>Status:</strong> {user.isActive ? "Active" : "Inactive"}
            </p>
          </div>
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
          <Button
            type="button"
            variant={config.confirmVariant}
            onClick={handleConfirm}
            disabled={isLoading}
          >
            {isLoading ? "Processing..." : config.confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}