import { Resend } from 'resend'
import { render } from '@react-email/render'
import { ReactElement } from 'react'
import { env, isEmailConfigured } from './env'

// Initialize Resend client
const resend = new Resend(env.RESEND_API_KEY)

// Email configuration
const EMAIL_CONFIG = {
  from: env.EMAIL_FROM,
  appUrl: env.APP_URL,
} as const

export interface EmailOptions {
  to: string | string[]
  subject: string
  template: ReactElement
  text?: string
}

export interface EmailResponse {
  success: boolean
  data?: { id: string } | unknown
  error?: string
}

/**
 * Send an email using React Email template and Resend
 */
export async function sendEmail({
  to,
  subject,
  template,
  text
}: EmailOptions): Promise<EmailResponse> {
  try {
    // Validate email configuration
    if (!isEmailConfigured()) {
      throw new Error('Email service not configured. Please set RESEND_API_KEY and EMAIL_FROM environment variables.')
    }

    // Render the React template to HTML
    const html = await render(template)

    // Generate plain text fallback if not provided
    const plainText = text || await render(template, { plainText: true })

    // Send email via Resend
    const response = await resend.emails.send({
      from: EMAIL_CONFIG.from,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      text: plainText,
    })

    if (response.error) {
      console.error('Email sending failed:', response.error)
      return {
        success: false,
        error: response.error.message || 'Failed to send email'
      }
    }

    console.log('Email sent successfully:', response.data?.id)
    return {
      success: true,
      data: response.data
    }
  } catch (error) {
    console.error('Email service error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown email error'
    }
  }
}

/**
 * Send email with retry logic for better reliability
 */
export async function sendEmailWithRetry(
  options: EmailOptions,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<EmailResponse> {
  let lastError: string = ''

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const result = await sendEmail(options)

    if (result.success) {
      return result
    }

    lastError = result.error || 'Unknown error'

    // Don't retry on client errors (4xx)
    if (lastError.includes('4')) {
      break
    }

    // Wait before retrying (exponential backoff)
    if (attempt < maxRetries) {
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, attempt - 1)))
    }
  }

  return {
    success: false,
    error: `Failed after ${maxRetries} attempts: ${lastError}`
  }
}

/**
 * Queue email for background processing (simplified version)
 * In production, you might want to use a proper queue system like Bull/BullMQ
 */
export async function queueEmail(options: EmailOptions): Promise<void> {
  // For now, just send immediately with retry
  // In production, this would add to a queue
  const result = await sendEmailWithRetry(options)

  if (!result.success) {
    console.error('Queued email failed:', result.error)
    // In production, you might want to store failed emails for later retry
  }
}

/**
 * Get email configuration for templates
 */
export function getEmailConfig() {
  return {
    ...EMAIL_CONFIG,
    isDev: process.env.NODE_ENV === 'development',
    isProd: process.env.NODE_ENV === 'production'
  }
}

/**
 * Validate email address
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Create unsubscribe URL (for future use)
 */
export function createUnsubscribeUrl(userId: string, token: string): string {
  return `${EMAIL_CONFIG.appUrl}/unsubscribe?user=${userId}&token=${token}`
}