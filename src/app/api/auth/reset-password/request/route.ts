import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { createSuccessResponse, handleApiError } from '@/lib/api-helpers'
import { forgotPasswordSchema } from '@/lib/validations'
import { generatePasswordResetToken } from '@/lib/password-reset-utils'
import { checkRateLimit, rateLimitConfigs, createRateLimitHeaders } from '@/lib/rate-limiter'
import { ValidationError } from '@/lib/errors'
import {
  sendEmailWithPreferences,
  generateUnsubscribeToken,
  createUnsubscribeUrl,
  logEmailAttempt,
  getEmailConfig
} from '@/lib/email'
import PasswordResetEmail from '@/emails/templates/password-reset'

export async function POST(request: NextRequest) {
  try {
    // Rate limiting - strict for password reset requests
    const rateLimitResult = checkRateLimit(request, rateLimitConfigs.auth)

    if (!rateLimitResult.success) {
      return new Response(
        JSON.stringify({
          error: 'Too many password reset attempts. Please try again later.',
          code: 'RATE_LIMITED'
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            ...createRateLimitHeaders(rateLimitResult)
          }
        }
      )
    }

    // Parse and validate request body
    const body = await request.json()
    const validationResult = forgotPasswordSchema.safeParse(body)

    if (!validationResult.success) {
      throw new ValidationError(
        `Validation failed: ${validationResult.error.errors.map(e => e.message).join(', ')}`
      )
    }

    const { email } = validationResult.data

    // Find user by email (but don't reveal if they exist or not)
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true
      }
    })

    // Always return the same response for security (timing attack prevention)
    const standardResponse = createSuccessResponse(
      { message: 'If an account with that email exists, we have sent password reset instructions.' },
      200
    )

    // If user doesn't exist or is inactive, still return success but don't send email
    if (!user || !user.isActive) {
      return standardResponse
    }

    try {
      // Generate password reset token
      const token = await generatePasswordResetToken(user.id)

      // Send password reset email (don't block response on email failure)
      sendPasswordResetEmail(user, token).catch(error => {
        console.error('Failed to send password reset email:', error)
      })

    } catch (error) {
      // Log the error but still return success response for security
      console.error('Password reset token generation failed:', error)
    }

    return standardResponse

  } catch (error) {
    return handleApiError(error as Error, 'Failed to process password reset request')
  }
}

async function sendPasswordResetEmail(user: any, token: string) {
  try {
    const { appUrl } = getEmailConfig()

    // Generate unsubscribe token
    const unsubscribeToken = await generateUnsubscribeToken(user.id)
    if (!unsubscribeToken) {
      throw new Error('Failed to generate unsubscribe token')
    }

    const unsubscribeUrl = createUnsubscribeUrl(user.id, unsubscribeToken)
    const resetUrl = `${appUrl}/reset-password/${token}`

    const subject = 'Reset your TransfactorAI CRM password'

    const emailResult = await sendEmailWithPreferences({
      to: user.email,
      subject,
      template: PasswordResetEmail({
        userName: user.name || user.email,
        resetUrl,
        unsubscribeUrl,
        expirationHours: 24
      }),
      type: 'transactional' // Password reset emails are transactional, not marketing
    })

    // Log the email attempt
    await logEmailAttempt(
      user.email,
      subject,
      'transactional',
      emailResult.success,
      emailResult.error
    )

    if (!emailResult.success) {
      console.error('Password reset email failed:', emailResult.error)
    } else {
      console.log('Password reset email sent successfully to:', user.email)
    }
  } catch (error) {
    console.error('Error in sendPasswordResetEmail:', error)
    await logEmailAttempt(
      user.email,
      'Password reset email',
      'transactional',
      false,
      error instanceof Error ? error.message : 'Unknown error'
    )
  }
}