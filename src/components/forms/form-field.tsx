'use client'

import React from "react"
import { UseFormRegisterReturn, FieldError } from "react-hook-form"
import { cn } from "@/lib/cn"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"

interface FormFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  registration?: UseFormRegisterReturn
  error?: FieldError | string
  required?: boolean
  description?: string
}

export const FormField = React.forwardRef<HTMLInputElement, FormFieldProps>(
  ({ label, registration, error, required, description, className, ...props }, ref) => {
    const errorMessage = typeof error === "string" ? error : error?.message

    return (
      <div className="space-y-2">
        <Label
          htmlFor={registration?.name || props.id}
          className={cn(
            "text-sm font-medium",
            required && "after:content-['*'] after:ml-0.5 after:text-red-500"
          )}
        >
          {label}
        </Label>

        {description && (
          <p className="text-sm text-muted-foreground">
            {description}
          </p>
        )}

        <Input
          ref={ref}
          id={registration?.name || props.id}
          className={cn(
            errorMessage && "border-red-500 focus:border-red-500 focus:ring-red-500",
            className
          )}
          aria-invalid={!!errorMessage}
          aria-describedby={
            errorMessage
              ? `${registration?.name || props.id}-error`
              : undefined
          }
          {...registration}
          {...props}
        />

        {errorMessage && (
          <p
            id={`${registration?.name || props.id}-error`}
            className="text-sm text-red-600"
            role="alert"
          >
            {errorMessage}
          </p>
        )}
      </div>
    )
  }
)

FormField.displayName = "FormField"