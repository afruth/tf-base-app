import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { createSuccessResponse, handleApiError } from '@/lib/api-helpers'
import { confirmPasswordResetSchema } from '@/lib/validations'
import {
  validatePasswordResetToken,
  markPasswordResetTokenAsUsed,
  invalidateAllPasswordResetTokens
} from '@/lib/password-reset-utils'
import { hashPassword } from '@/lib/server-utils'
import { ValidationError } from '@/lib/errors'

export async function POST(request: NextRequest) {
  try {
    // Parse and validate request body
    const body = await request.json()
    const validationResult = confirmPasswordResetSchema.safeParse(body)

    if (!validationResult.success) {
      throw new ValidationError(
        `Validation failed: ${validationResult.error.errors.map(e => e.message).join(', ')}`
      )
    }

    const { token, password } = validationResult.data

    // Validate the password reset token
    const tokenValidation = await validatePasswordResetToken(token)
    const { user } = tokenValidation

    // Hash the new password
    const hashedPassword = await hashPassword(password)

    // Start a transaction to update password and invalidate tokens
    await prisma.$transaction(async (tx) => {
      // Update user password
      await tx.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          updatedAt: new Date()
        }
      })

      // Mark the current token as used
      await tx.passwordResetToken.update({
        where: { token },
        data: {
          isUsed: true,
          updatedAt: new Date()
        }
      })

      // Invalidate all other password reset tokens for this user
      await tx.passwordResetToken.updateMany({
        where: {
          userId: user.id,
          token: { not: token },
          isUsed: false
        },
        data: {
          isUsed: true,
          updatedAt: new Date()
        }
      })

      // Optional: Invalidate all active sessions for security
      // This forces the user to log in again with the new password
      await tx.session.deleteMany({
        where: { userId: user.id }
      })
    })

    console.log(`Password successfully reset for user: ${user.email}`)

    return createSuccessResponse(
      {
        message: 'Password has been successfully reset. You can now log in with your new password.',
        user: {
          id: user.id,
          email: user.email,
          name: user.name
        }
      },
      200,
      'Password reset successful'
    )

  } catch (error) {
    return handleApiError(error as Error, 'Failed to reset password')
  }
}