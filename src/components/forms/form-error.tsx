import React from "react"
import { cn } from "@/lib/cn"
import { AlertCircle } from "lucide-react"

interface FormErrorProps {
  message?: string
  className?: string
}

export function FormError({ message, className }: FormErrorProps) {
  if (!message) return null

  return (
    <div
      className={cn(
        "flex items-center gap-2 p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md",
        className
      )}
      role="alert"
    >
      <AlertCircle className="h-4 w-4 flex-shrink-0" />
      <span>{message}</span>
    </div>
  )
}

interface FormSuccessProps {
  message?: string
  className?: string
}

export function FormSuccess({ message, className }: FormSuccessProps) {
  if (!message) return null

  return (
    <div
      className={cn(
        "flex items-center gap-2 p-3 text-sm text-green-600 bg-green-50 border border-green-200 rounded-md",
        className
      )}
      role="alert"
    >
      <div className="h-4 w-4 flex-shrink-0 rounded-full bg-green-600 text-white flex items-center justify-center">
        <span className="text-xs">✓</span>
      </div>
      <span>{message}</span>
    </div>
  )
}