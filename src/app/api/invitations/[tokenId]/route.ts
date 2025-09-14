import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import {
  withOrganization,
  createErrorResponse,
  createSuccessResponse
} from '@/lib/api-helpers'
import { hasPermission, Permission } from '@/lib/permissions'
import { auth } from '@/lib/auth'
import { sendEmailWithRetry } from '@/lib/email'
import { generateInvitationUrl } from '@/lib/invitation-utils'
import InvitationEmail from '@/emails/templates/invitation'
import type { RequestWithOrganization } from '@/lib/api-helpers'

// Get invitation details
export const GET = withOrganization(async (req: RequestWithOrganization, { params }: { params: { tokenId: string } }) => {
  try {
    const session = await auth()
    if (!session?.user) {
      return createErrorResponse('Unauthorized', 401)
    }

    if (!hasPermission(session.user, Permission.VIEW_USERS)) {
      return createErrorResponse('Insufficient permissions', 403)
    }

    const invitation = await prisma.invitationToken.findFirst({
      where: {
        id: params.tokenId,
        organizationId: req.organizationId
      },
      include: {
        inviter: {
          select: {
            name: true,
            email: true
          }
        }
      }
    })

    if (!invitation) {
      return createErrorResponse('Invitation not found', 404)
    }

    const status = invitation.isUsed
      ? 'used'
      : invitation.expiresAt < new Date()
        ? 'expired'
        : 'pending'

    return createSuccessResponse({
      invitation: {
        ...invitation,
        status,
        inviterName: invitation.inviter.name || invitation.inviter.email
      }
    })

  } catch (error) {
    console.error('Error fetching invitation:', error)
    return createErrorResponse('Failed to fetch invitation', 500)
  }
})

// Resend invitation email
export const POST = withOrganization(async (req: RequestWithOrganization, { params }: { params: { tokenId: string } }) => {
  try {
    const session = await auth()
    if (!session?.user) {
      return createErrorResponse('Unauthorized', 401)
    }

    if (!hasPermission(session.user, Permission.CREATE_USERS)) {
      return createErrorResponse('Insufficient permissions', 403)
    }

    const invitation = await prisma.invitationToken.findFirst({
      where: {
        id: params.tokenId,
        organizationId: req.organizationId,
        isUsed: false // Can only resend unused invitations
      },
      include: {
        organization: { select: { name: true } },
        inviter: { select: { name: true } }
      }
    })

    if (!invitation) {
      return createErrorResponse('Active invitation not found', 404)
    }

    if (invitation.expiresAt < new Date()) {
      return createErrorResponse('Cannot resend expired invitation', 400)
    }

    // Generate invitation URL
    const acceptUrl = generateInvitationUrl(invitation.token)

    // Determine invitee name (we might not have it stored, so use email as fallback)
    const inviteeName = invitation.email.split('@')[0]

    // Send invitation email
    const emailResult = await sendEmailWithRetry({
      to: invitation.email,
      subject: `Reminder: You're invited to join ${invitation.organization.name} on TransfactorAI CRM`,
      template: InvitationEmail({
        inviteeName,
        organizationName: invitation.organization.name,
        inviterName: invitation.inviter.name || 'Someone',
        role: invitation.role,
        acceptUrl,
        expiresAt: invitation.expiresAt
      })
    })

    if (!emailResult.success) {
      return createErrorResponse(
        `Failed to resend invitation: ${emailResult.error}`,
        500
      )
    }

    return createSuccessResponse(
      { emailSent: true },
      'Invitation resent successfully'
    )

  } catch (error) {
    console.error('Error resending invitation:', error)
    return createErrorResponse('Failed to resend invitation', 500)
  }
})

// Delete/revoke invitation
export const DELETE = withOrganization(async (req: RequestWithOrganization, { params }: { params: { tokenId: string } }) => {
  try {
    const session = await auth()
    if (!session?.user) {
      return createErrorResponse('Unauthorized', 401)
    }

    if (!hasPermission(session.user, Permission.CREATE_USERS)) {
      return createErrorResponse('Insufficient permissions', 403)
    }

    const invitation = await prisma.invitationToken.findFirst({
      where: {
        id: params.tokenId,
        organizationId: req.organizationId
      }
    })

    if (!invitation) {
      return createErrorResponse('Invitation not found', 404)
    }

    if (invitation.isUsed) {
      return createErrorResponse('Cannot delete used invitation', 400)
    }

    await prisma.invitationToken.delete({
      where: { id: params.tokenId }
    })

    return createSuccessResponse(
      {},
      'Invitation revoked successfully'
    )

  } catch (error) {
    console.error('Error deleting invitation:', error)
    return createErrorResponse('Failed to delete invitation', 500)
  }
})