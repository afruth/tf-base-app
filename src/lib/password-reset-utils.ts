import { prisma } from '@/lib/db'
import crypto from 'crypto'
import { DuplicateResourceError, NotFoundError, ValidationError } from '@/lib/errors'

/**
 * Password reset token configuration
 */
export const PASSWORD_RESET_CONFIG = {
  // Token expires in 24 hours
  EXPIRES_IN_MS: 24 * 60 * 60 * 1000,
  // Token length in bytes (64 hex characters)
  TOKEN_LENGTH: 32
}

/**
 * Generate a secure password reset token for a user
 */
export async function generatePasswordResetToken(userId: string): Promise<string> {
  // First, check if user exists
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true }
  })

  if (!user) {
    throw new NotFoundError('User not found')
  }

  // Generate secure random token
  const token = crypto.randomBytes(PASSWORD_RESET_CONFIG.TOKEN_LENGTH).toString('hex')
  const expiresAt = new Date(Date.now() + PASSWORD_RESET_CONFIG.EXPIRES_IN_MS)

  try {
    // Create the password reset token
    await prisma.passwordResetToken.create({
      data: {
        userId,
        token,
        expiresAt
      }
    })

    return token
  } catch (error) {
    // Handle potential duplicate token (extremely unlikely but possible)
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      throw new DuplicateResourceError('Failed to generate unique token, please try again')
    }
    throw error
  }
}

/**
 * Validate a password reset token
 */
export async function validatePasswordResetToken(token: string) {
  if (!token || token.length !== PASSWORD_RESET_CONFIG.TOKEN_LENGTH * 2) {
    throw new ValidationError('Invalid token format')
  }

  // Find the token and include user information
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { token },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true
        }
      }
    }
  })

  if (!resetToken) {
    throw new NotFoundError('Invalid or expired reset token')
  }

  // Check if token is already used
  if (resetToken.isUsed) {
    throw new ValidationError('This reset token has already been used')
  }

  // Check if token is expired
  if (resetToken.expiresAt < new Date()) {
    throw new ValidationError('This reset token has expired')
  }

  return {
    tokenRecord: resetToken,
    user: resetToken.user
  }
}

/**
 * Mark a password reset token as used
 */
export async function markPasswordResetTokenAsUsed(token: string): Promise<void> {
  await prisma.passwordResetToken.update({
    where: { token },
    data: {
      isUsed: true,
      updatedAt: new Date()
    }
  })
}

/**
 * Clean up expired password reset tokens
 * This should be run periodically (e.g., daily via cron job)
 */
export async function cleanupExpiredPasswordResetTokens(): Promise<number> {
  const result = await prisma.passwordResetToken.deleteMany({
    where: {
      OR: [
        { expiresAt: { lt: new Date() } },
        { isUsed: true }
      ]
    }
  })

  return result.count
}

/**
 * Get user by password reset token (without validating expiration)
 * Used for getting user info even if token is expired
 */
export async function getUserByPasswordResetToken(token: string) {
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { token },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true
        }
      }
    }
  })

  return resetToken ? resetToken.user : null
}

/**
 * Check if user has any pending (valid, unused) password reset tokens
 */
export async function hasPendingPasswordResetToken(userId: string): Promise<boolean> {
  const count = await prisma.passwordResetToken.count({
    where: {
      userId,
      isUsed: false,
      expiresAt: { gt: new Date() }
    }
  })

  return count > 0
}

/**
 * Invalidate all password reset tokens for a user
 * Useful when user successfully logs in or changes password
 */
export async function invalidateAllPasswordResetTokens(userId: string): Promise<number> {
  const result = await prisma.passwordResetToken.updateMany({
    where: {
      userId,
      isUsed: false
    },
    data: {
      isUsed: true,
      updatedAt: new Date()
    }
  })

  return result.count
}

/**
 * Get password reset token statistics (for admin/monitoring)
 */
export async function getPasswordResetTokenStats() {
  const [totalTokens, usedTokens, expiredTokens, pendingTokens] = await Promise.all([
    prisma.passwordResetToken.count(),
    prisma.passwordResetToken.count({ where: { isUsed: true } }),
    prisma.passwordResetToken.count({
      where: {
        isUsed: false,
        expiresAt: { lt: new Date() }
      }
    }),
    prisma.passwordResetToken.count({
      where: {
        isUsed: false,
        expiresAt: { gt: new Date() }
      }
    })
  ])

  return {
    total: totalTokens,
    used: usedTokens,
    expired: expiredTokens,
    pending: pendingTokens
  }
}