import { NextRequest } from 'next/server'
import { createSuccessResponse, handleApiError } from '@/lib/api-helpers'
import { validateInvitationTokenSchema } from '@/lib/validations'
import { validateInvitationToken } from '@/lib/invitation-utils'
import { ValidationError } from '@/lib/errors'

export async function POST(request: NextRequest) {
  try {
    // Parse and validate request body
    const body = await request.json()
    const validationResult = validateInvitationTokenSchema.safeParse(body)

    if (!validationResult.success) {
      throw new ValidationError(
        `Validation failed: ${validationResult.error.errors.map(e => e.message).join(', ')}`
      )
    }

    const { token } = validationResult.data

    // Validate the invitation token (throws InvitationError if invalid)
    const tokenValidation = await validateInvitationToken(token)
    const invitation = tokenValidation.invitation

    return createSuccessResponse(
      {
        invitation: {
          email: invitation.email,
          role: invitation.role,
          organizationName: invitation.organizationName,
          inviterName: invitation.inviterName,
          expiresAt: invitation.expiresAt
        }
      },
      200,
      'Invitation is valid'
    )

  } catch (error) {
    return handleApiError(error as Error, 'Failed to validate invitation')
  }
}