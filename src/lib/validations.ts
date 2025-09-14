import { z } from "zod"
import { Role } from "@prisma/client"
import { OrganizationIndustry, OrganizationSize } from "@/types/organization"

// Common validation patterns
export const emailSchema = z.string()
  .min(1, "Email is required")
  .email("Invalid email format")

export const passwordSchema = z.string()
  .min(8, "Password must be at least 8 characters long")
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
    "Password must contain at least one uppercase letter, one lowercase letter, and one number"
  )


export const nameSchema = z.string()
  .min(1, "Name is required")
  .max(50, "Name must be no more than 50 characters")
  .regex(
    /^[a-zA-Z\s'-]+$/,
    "Name can only contain letters, spaces, apostrophes, and hyphens"
  )

// Authentication schemas
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required")
})

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: nameSchema
})

export const registerWithConfirmSchema = z.object({
  email: emailSchema,
  name: nameSchema,
  password: passwordSchema,
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"]
})

export const forgotPasswordSchema = z.object({
  email: emailSchema
})

export const resetPasswordSchema = z.object({
  password: passwordSchema,
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"]
})

export const confirmPasswordResetSchema = z.object({
  token: z.string().min(1, "Token is required"),
  password: passwordSchema,
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"]
})

// Organization validation schemas
export const organizationSchema = z.object({
  name: z.string()
    .min(1, "Organization name is required")
    .max(100, "Organization name must be no more than 100 characters"),
  domain: z.string()
    .min(1, "Domain is required")
    .regex(/^[a-z0-9-]+(\.[a-z0-9-]+)*$/i, "Please enter a valid domain (e.g., example.com)"),
  industry: z.nativeEnum(OrganizationIndustry, {
    errorMap: () => ({ message: "Please select an industry" })
  }),
  size: z.nativeEnum(OrganizationSize, {
    errorMap: () => ({ message: "Please select organization size" })
  })
})

// Client-side form validation (includes confirmPassword)
export const registerWithOrganizationSchema = z.object({
  email: emailSchema,
  name: nameSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
  organization: organizationSchema
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"]
})

// Server-side API validation (no confirmPassword needed)
export const registerApiSchema = z.object({
  email: emailSchema,
  name: nameSchema,
  password: passwordSchema,
  organization: organizationSchema
})

// Form validation helpers
export type LoginFormData = z.infer<typeof loginSchema>
export type RegisterFormData = z.infer<typeof registerSchema>
export type RegisterWithConfirmFormData = z.infer<typeof registerWithConfirmSchema>
export type RegisterWithOrganizationFormData = z.infer<typeof registerWithOrganizationSchema>
export type RegisterApiData = z.infer<typeof registerApiSchema>
export type OrganizationFormData = z.infer<typeof organizationSchema>
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>
export type ConfirmPasswordResetFormData = z.infer<typeof confirmPasswordResetSchema>

// Validation error messages
export const ValidationMessages = {
  REQUIRED: "This field is required",
  INVALID_EMAIL: "Please enter a valid email address",
  INVALID_PASSWORD: "Password does not meet requirements",
  PASSWORDS_DONT_MATCH: "Passwords don't match",
  USERNAME_TAKEN: "Username is already taken",
  EMAIL_TAKEN: "Email is already registered",
  INVALID_CREDENTIALS: "Invalid email or password",
  ACCOUNT_NOT_FOUND: "Account not found",
  ACCOUNT_DISABLED: "Account has been disabled"
} as const

// Generic validation helper
export function validateFormData<T>(schema: z.ZodSchema<T>, data: unknown): {
  success: boolean
  data?: T
  errors?: Record<string, string>
} {
  try {
    const result = schema.parse(data)
    return { success: true, data: result }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string> = {}
      error.issues.forEach((err: z.ZodIssue) => {
        const path = err.path.join('.')
        errors[path] = err.message
      })
      return { success: false, errors }
    }
    return { success: false, errors: { general: "Validation failed" } }
  }
}

// User management schemas
export const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  role: z.nativeEnum(Role, {
    errorMap: () => ({ message: "Please select a valid role" })
  }),
  isActive: z.boolean().optional().default(true)
})

export const updateUserSchema = z.object({
  name: nameSchema.optional(),
  email: emailSchema.optional(),
  role: z.nativeEnum(Role, {
    errorMap: () => ({ message: "Please select a valid role" })
  }).optional(),
  isActive: z.boolean().optional()
}).refine((data) => {
  // At least one field must be provided for update
  return Object.values(data).some(value => value !== undefined)
}, {
  message: "At least one field must be provided for update",
  path: []
})

export const userStatusUpdateSchema = z.object({
  isActive: z.boolean()
})

// Organization update schema (all fields optional for partial updates)
export const updateOrganizationSchema = z.object({
  name: z.string()
    .min(1, "Organization name is required")
    .max(100, "Organization name must be no more than 100 characters")
    .optional(),
  domain: z.string()
    .min(1, "Domain is required")
    .regex(/^[a-z0-9-]+(\.[a-z0-9-]+)*$/i, "Please enter a valid domain (e.g., example.com)")
    .optional(),
  industry: z.nativeEnum(OrganizationIndustry).optional(),
  size: z.nativeEnum(OrganizationSize).optional()
}).refine((data) => {
  // At least one field must be provided for update
  return Object.values(data).some(value => value !== undefined)
}, {
  message: "At least one field must be provided for update",
  path: []
})

// User form validation types
export type CreateUserFormData = z.infer<typeof createUserSchema>
export type UpdateUserFormData = z.infer<typeof updateUserSchema>
export type UserStatusUpdateData = z.infer<typeof userStatusUpdateSchema>
export type UpdateOrganizationFormData = z.infer<typeof updateOrganizationSchema>

// Invitation schemas
export const inviteUserSchema = z.object({
  email: emailSchema,
  name: nameSchema,
  role: z.nativeEnum(Role, {
    errorMap: () => ({ message: "Please select a valid role" })
  })
})

export const acceptInvitationSchema = z.object({
  token: z.string().min(1, "Invitation token is required"),
  password: passwordSchema,
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"]
})

export const validateInvitationTokenSchema = z.object({
  token: z.string().min(1, "Invitation token is required")
})

export const resendInvitationSchema = z.object({
  tokenId: z.string().min(1, "Token ID is required")
})

export const revokeInvitationSchema = z.object({
  tokenId: z.string().min(1, "Token ID is required")
})

// Invitation form validation types
export type InviteUserFormData = z.infer<typeof inviteUserSchema>
export type AcceptInvitationFormData = z.infer<typeof acceptInvitationSchema>
export type ValidateInvitationTokenData = z.infer<typeof validateInvitationTokenSchema>
export type ResendInvitationData = z.infer<typeof resendInvitationSchema>
export type RevokeInvitationData = z.infer<typeof revokeInvitationSchema>