import { z } from 'zod'

/**
 * Environment variable validation schema
 * Ensures all required environment variables are present and valid
 */
const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // Authentication
  AUTH_SECRET: z.string().min(1, 'AUTH_SECRET is required'),
  NEXTAUTH_URL: z.string().url('NEXTAUTH_URL must be a valid URL').optional(),

  // Email Service
  RESEND_API_KEY: z.string()
    .min(1, 'RESEND_API_KEY is required for email functionality')
    .startsWith('re_', 'RESEND_API_KEY must start with "re_"')
    .optional(),
  EMAIL_FROM: z.string()
    .email('EMAIL_FROM must be a valid email address')
    .optional()
    .default('noreply@localhost'),
  APP_URL: z.string()
    .url('APP_URL must be a valid URL')
    .optional()
    .default('http://localhost:3000'),

  // Development
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  AUTH_DEBUG: z.string().optional()
})

// Export validated environment variables
export const env = envSchema.parse(process.env)

/**
 * Check if email functionality is properly configured
 */
export function isEmailConfigured(): boolean {
  return !!(env.RESEND_API_KEY && env.EMAIL_FROM)
}

/**
 * Get email configuration status for debugging
 */
export function getEmailConfigStatus() {
  return {
    hasResendKey: !!env.RESEND_API_KEY,
    hasFromEmail: !!env.EMAIL_FROM,
    hasAppUrl: !!env.APP_URL,
    isConfigured: isEmailConfigured(),
    isDevelopment: env.NODE_ENV === 'development'
  }
}

/**
 * Validate environment variables on startup
 */
export function validateEnvironment() {
  try {
    envSchema.parse(process.env)
    console.log('✅ Environment variables validated successfully')

    if (!isEmailConfigured()) {
      console.warn('⚠️  Email functionality disabled - missing RESEND_API_KEY or EMAIL_FROM')
    } else {
      console.log('✅ Email functionality configured')
    }

    return true
  } catch (error) {
    console.error('❌ Environment variable validation failed:')
    if (error instanceof z.ZodError) {
      error.issues.forEach((err: any) => {
        console.error(`  - ${err.path.join('.')}: ${err.message}`)
      })
    } else {
      console.error(error)
    }
    return false
  }
}