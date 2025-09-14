import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { createSuccessResponse, handleApiError } from '@/lib/api-helpers'
import { acceptInvitationSchema } from '@/lib/validations'
import { validateInvitationToken, markInvitationAsUsed } from '@/lib/invitation-utils'
import { hashPassword } from '@/lib/server-utils'
import { ValidationError, DuplicateResourceError } from '@/lib/errors'
import {
  sendEmailWithPreferences,
  generateUnsubscribeToken,
  createUnsubscribeUrl,
  logEmailAttempt,
  getEmailConfig
} from '@/lib/email'
import WelcomeUserEmail from '@/emails/templates/welcome-user'

export async function POST(request: NextRequest) {
  try {
    // Parse and validate request body
    const body = await request.json()
    const validationResult = acceptInvitationSchema.safeParse(body)

    if (!validationResult.success) {
      throw new ValidationError(
        `Validation failed: ${validationResult.error.errors.map(e => e.message).join(', ')}`
      )
    }

    const { token, password } = validationResult.data

    // Validate the invitation token (throws InvitationError if invalid)
    const tokenValidation = await validateInvitationToken(token)
    const invitation = tokenValidation.invitation

    // Check if user already exists (shouldn't happen but let's be safe)
    const existingUser = await prisma.user.findFirst({
      where: {
        email: invitation.email,
        organizationId: invitation.organizationId
      }
    })

    if (existingUser) {
      throw new DuplicateResourceError(
        'User with this email already exists in the organization',
        'user'
      )
    }

    // Hash the password
    const hashedPassword = await hashPassword(password)

    // Start a transaction to create user and mark invitation as used
    const result = await prisma.$transaction(async (tx) => {
      // Create the user
      const newUser = await tx.user.create({
        data: {
          email: invitation.email,
          password: hashedPassword,
          role: invitation.role,
          organizationId: invitation.organizationId,
          isActive: true,
          needsPasswordSetup: false
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          organizationId: true,
          createdAt: true
        }
      })

      // Mark invitation as used
      await tx.invitationToken.update({
        where: { token },
        data: { isUsed: true }
      })

      return newUser
    })

    // Send welcome email (don't block response on email failure)
    sendWelcomeEmail(result, invitation).catch(error => {
      console.error('Failed to send welcome email:', error)
    })

    return createSuccessResponse(
      {
        user: result,
        organizationName: invitation.organizationName
      },
      200,
      'Account created successfully! You can now log in.'
    )

  } catch (error) {
    return handleApiError(error as Error, 'Failed to accept invitation')
  }
}

async function sendWelcomeEmail(user: any, invitation: any) {
  try {
    const { appUrl } = getEmailConfig()

    // Generate unsubscribe token
    const unsubscribeToken = await generateUnsubscribeToken(user.id)
    if (!unsubscribeToken) {
      throw new Error('Failed to generate unsubscribe token')
    }

    const unsubscribeUrl = createUnsubscribeUrl(user.id, unsubscribeToken)
    const dashboardUrl = `${appUrl}/dashboard`

    const subject = `Welcome to ${invitation.organizationName} on TransfactorAI CRM!`

    const emailResult = await sendEmailWithPreferences({
      to: user.email,
      subject,
      template: WelcomeUserEmail({
        userName: user.name || user.email,
        organizationName: invitation.organizationName,
        role: user.role,
        inviterName: invitation.inviterName,
        dashboardUrl,
        unsubscribeUrl
      }),
      type: 'marketing'
    })

    // Log the email attempt
    await logEmailAttempt(
      user.email,
      subject,
      'marketing',
      emailResult.success,
      emailResult.error
    )

    if (!emailResult.success) {
      console.error('Welcome email failed:', emailResult.error)
    } else {
      console.log('Welcome email sent successfully to:', user.email)
    }
  } catch (error) {
    console.error('Error in sendWelcomeEmail:', error)
    await logEmailAttempt(
      user.email,
      'Welcome email',
      'marketing',
      false,
      error instanceof Error ? error.message : 'Unknown error'
    )
  }
}