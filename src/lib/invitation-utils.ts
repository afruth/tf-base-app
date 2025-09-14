import { randomBytes, createHash } from 'crypto'
import { prisma } from './db'
import { Role } from '@prisma/client'
import { InvitationError, DuplicateResourceError } from './errors'

/**
 * Generate a secure random token for invitations
 */
export function generateInvitationToken(): string {
  return randomBytes(32).toString('hex')
}

/**
 * Generate invitation expiry date (48 hours from now)
 */
export function generateInvitationExpiry(): Date {
  const expiry = new Date()
  expiry.setHours(expiry.getHours() + 48)
  return expiry
}

/**
 * Create a secure hash of the invitation token for storage
 */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/**
 * Validate an invitation token and return the invitation details
 * Throws InvitationError for invalid, expired, or used invitations
 */
export async function validateInvitationToken(token: string) {
  const invitation = await prisma.invitationToken.findUnique({
    where: { token },
    include: {
      organization: {
        select: {
          id: true,
          name: true,
          domain: true
        }
      },
      inviter: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    }
  })

  if (!invitation) {
    throw new InvitationError('Invalid invitation token', 'INVALID_TOKEN')
  }

  if (invitation.isUsed) {
    throw new InvitationError('This invitation has already been used', 'ALREADY_USED')
  }

  if (invitation.expiresAt < new Date()) {
    throw new InvitationError('This invitation has expired', 'EXPIRED')
  }

  return {
    valid: true,
    invitation: {
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      organizationId: invitation.organizationId,
      organizationName: invitation.organization.name,
      inviterName: invitation.inviter.name || 'Someone',
      expiresAt: invitation.expiresAt
    }
  }
}

/**
 * Create an invitation token in the database
 */
export async function createInvitationToken({
  email,
  role,
  organizationId,
  invitedBy
}: {
  email: string
  role: Role
  organizationId: string
  invitedBy: string
}) {
  const token = generateInvitationToken()
  const expiresAt = generateInvitationExpiry()

  try {
    const invitation = await prisma.invitationToken.create({
      data: {
        email,
        token,
        role,
        organizationId,
        invitedBy,
        expiresAt
      },
      include: {
        organization: {
          select: {
            name: true
          }
        },
        inviter: {
          select: {
            name: true
          }
        }
      }
    })

    return {
      success: true,
      invitation: {
        ...invitation,
        organizationName: invitation.organization.name,
        inviterName: invitation.inviter.name || 'Someone'
      }
    }
  } catch (error) {
    console.error('Error creating invitation token:', error)
    return { success: false, error: 'Failed to create invitation' }
  }
}

/**
 * Mark an invitation token as used
 */
export async function markInvitationAsUsed(token: string) {
  try {
    await prisma.invitationToken.update({
      where: { token },
      data: { isUsed: true }
    })
    return { success: true }
  } catch (error) {
    console.error('Error marking invitation as used:', error)
    return { success: false, error: 'Failed to update invitation' }
  }
}

/**
 * Clean up expired invitation tokens (run this periodically)
 */
export async function cleanupExpiredInvitations() {
  try {
    const result = await prisma.invitationToken.deleteMany({
      where: {
        expiresAt: {
          lt: new Date()
        },
        isUsed: false
      }
    })
    console.log(`Cleaned up ${result.count} expired invitations`)
    return { success: true, cleanedUp: result.count }
  } catch (error) {
    console.error('Error cleaning up expired invitations:', error)
    return { success: false, error: 'Failed to cleanup invitations' }
  }
}

/**
 * Check if email is already invited to organization
 * Throws DuplicateResourceError if invitation already exists
 */
export async function checkExistingInvitation(email: string, organizationId: string) {
  const existingInvitation = await prisma.invitationToken.findFirst({
    where: {
      email,
      organizationId,
      isUsed: false,
      expiresAt: {
        gt: new Date()
      }
    }
  })

  if (existingInvitation) {
    throw new DuplicateResourceError('There is already a pending invitation for this email address', 'invitation')
  }
}

/**
 * Check if email is already invited to organization (non-throwing version)
 */
export async function isEmailAlreadyInvited(email: string, organizationId: string) {
  const existingInvitation = await prisma.invitationToken.findFirst({
    where: {
      email,
      organizationId,
      isUsed: false,
      expiresAt: {
        gt: new Date()
      }
    }
  })

  return !!existingInvitation
}

/**
 * Generate the invitation acceptance URL
 */
export function generateInvitationUrl(token: string, baseUrl: string = process.env.APP_URL || 'http://localhost:3000'): string {
  return `${baseUrl}/accept-invitation?token=${token}`
}