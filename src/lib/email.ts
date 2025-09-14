import { Resend } from 'resend'
import { render } from '@react-email/render'
import { ReactElement } from 'react'
import { env, isEmailConfigured } from './env'
import { prisma } from './db'
import crypto from 'crypto'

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
  type?: EmailType
}

export type EmailType = 'transactional' | 'marketing' | 'notifications'

export interface EmailPreferences {
  marketing: boolean
  notifications: boolean
  updates: boolean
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
 * Create unsubscribe URL
 */
export function createUnsubscribeUrl(userId: string, token: string): string {
  return `${EMAIL_CONFIG.appUrl}/unsubscribe?user=${userId}&token=${token}`
}

/**
 * Get default email preferences
 */
export function getDefaultEmailPreferences(): EmailPreferences {
  return {
    marketing: true,
    notifications: true,
    updates: true
  }
}

/**
 * Get user's email preferences from database
 */
export async function getUserEmailPreferences(userId: string): Promise<EmailPreferences | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { emailPreferences: true }
    })

    if (!user?.emailPreferences) {
      return null
    }

    return user.emailPreferences as EmailPreferences
  } catch (error) {
    console.error('Error fetching user email preferences:', error)
    return null
  }
}

/**
 * Set user's email preferences
 */
export async function setUserEmailPreferences(userId: string, preferences: EmailPreferences): Promise<boolean> {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { emailPreferences: preferences }
    })
    return true
  } catch (error) {
    console.error('Error setting user email preferences:', error)
    return false
  }
}

/**
 * Generate unsubscribe token for user
 */
export async function generateUnsubscribeToken(userId: string): Promise<string | null> {
  try {
    const token = crypto.randomBytes(32).toString('hex')

    await prisma.user.update({
      where: { id: userId },
      data: { unsubscribeToken: token }
    })

    return token
  } catch (error) {
    console.error('Error generating unsubscribe token:', error)
    return null
  }
}

/**
 * Check if user allows a specific type of email
 */
export async function canSendEmail(userId: string, emailType: EmailType): Promise<boolean> {
  // Transactional emails are always allowed
  if (emailType === 'transactional') {
    return true
  }

  const preferences = await getUserEmailPreferences(userId)
  if (!preferences) {
    // Default to allowing if preferences not set
    return true
  }

  switch (emailType) {
    case 'marketing':
      return preferences.marketing
    case 'notifications':
      return preferences.notifications
    default:
      return true
  }
}

/**
 * Check if user allows email by email address
 */
export async function canSendEmailByAddress(email: string, emailType: EmailType): Promise<boolean> {
  // Transactional emails are always allowed
  if (emailType === 'transactional') {
    return true
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true }
    })

    if (!user) {
      // Allow emails to non-users (they can unsubscribe later)
      return true
    }

    return await canSendEmail(user.id, emailType)
  } catch (error) {
    console.error('Error checking email permissions by address:', error)
    return true // Default to allowing
  }
}

/**
 * Send email with preference checking
 */
export async function sendEmailWithPreferences(options: EmailOptions): Promise<EmailResponse> {
  const { to, type = 'transactional' } = options

  // Check preferences for single recipient
  if (typeof to === 'string') {
    const canSend = await canSendEmailByAddress(to, type)
    if (!canSend) {
      return {
        success: false,
        error: 'User has opted out of this type of email'
      }
    }
  } else {
    // For multiple recipients, filter out those who have opted out
    const allowedRecipients = []
    for (const email of to) {
      const canSend = await canSendEmailByAddress(email, type)
      if (canSend) {
        allowedRecipients.push(email)
      }
    }

    if (allowedRecipients.length === 0) {
      return {
        success: false,
        error: 'All recipients have opted out of this type of email'
      }
    }

    options.to = allowedRecipients
  }

  return await sendEmail(options)
}

/**
 * Log email sending attempt
 */
export async function logEmailAttempt(
  to: string | string[],
  subject: string,
  type: EmailType,
  success: boolean,
  error?: string
): Promise<void> {
  try {
    const recipients = Array.isArray(to) ? to : [to]
    const logData = {
      recipients: recipients.join(', '),
      subject,
      type,
      success,
      error,
      sentAt: new Date()
    }

    console.log('Email attempt logged:', logData)
    // In a production app, you might want to store this in a dedicated email_logs table
  } catch (logError) {
    console.error('Error logging email attempt:', logError)
  }
}