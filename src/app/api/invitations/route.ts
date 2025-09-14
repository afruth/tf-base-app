import { prisma } from '@/lib/db'
import {
  withOrganization,
  createSuccessResponse,
  createPaginatedResponse,
  handleApiError
} from '@/lib/api-helpers'
import { parsePaginationParams } from '@/lib/utils'
import { hasPermission, Permission, canManageRole } from '@/lib/permissions'
import { auth } from '@/lib/auth'
import { inviteUserSchema } from '@/lib/validations'
import { sendEmailWithRetry } from '@/lib/email'
import {
  createInvitationToken,
  generateInvitationUrl,
  checkExistingInvitation
} from '@/lib/invitation-utils'
import InvitationEmail from '@/emails/templates/invitation'
import type { RequestWithOrganization } from '@/lib/api-helpers'
import { ValidationError, PermissionError, DuplicateResourceError } from '@/lib/errors'

export const GET = withOrganization(async (req: RequestWithOrganization) => {
  try {
    // Get current user session for permission check
    const session = await auth()
    if (!session?.user) {
      return createErrorResponse('Unauthorized', 401)
    }

    // Check if user has permission to view invitations
    if (!hasPermission(session.user, Permission.VIEW_USERS)) {
      return createErrorResponse('Insufficient permissions', 403)
    }

    const { searchParams } = new URL(req.url)
    const { page, limit, offset } = parsePaginationParams(searchParams)

    // Get filter parameters
    const statusFilter = searchParams.get('status') || 'all' // all, pending, expired, used

    // Build where clause for filtering
    interface WhereClause {
      organizationId: string
      isUsed?: boolean
      expiresAt?: { gt?: Date; lt?: Date }
    }

    const where: WhereClause = {
      organizationId: req.organizationId
    }

    // Add status filter
    if (statusFilter === 'pending') {
      where.isUsed = false
      where.expiresAt = { gt: new Date() }
    } else if (statusFilter === 'expired') {
      where.isUsed = false
      where.expiresAt = { lt: new Date() }
    } else if (statusFilter === 'used') {
      where.isUsed = true
    }

    // Get total count for pagination
    const total = await prisma.invitationToken.count({ where })

    // Fetch invitations with pagination
    const invitations = await prisma.invitationToken.findMany({
      where,
      select: {
        id: true,
        email: true,
        role: true,
        expiresAt: true,
        isUsed: true,
        createdAt: true,
        inviter: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: [
        { createdAt: 'desc' }
      ],
      skip: offset,
      take: limit
    })

    // Add computed status field
    const invitationsWithStatus = invitations.map(invitation => ({
      ...invitation,
      status: invitation.isUsed
        ? 'used'
        : invitation.expiresAt < new Date()
          ? 'expired'
          : 'pending',
      inviterName: invitation.inviter.name || invitation.inviter.email
    }))

    return createPaginatedResponse(
      invitationsWithStatus,
      {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    )

  } catch (error) {
    console.error('Error fetching invitations:', error)
    return createErrorResponse(
      'Failed to fetch invitations',
      500,
      'FETCH_INVITATIONS_ERROR'
    )
  }
})

export const POST = withOrganization(async (req: RequestWithOrganization) => {
  try {
    // Get current user session for permission check
    const session = await auth()
    if (!session?.user) {
      return createErrorResponse('Unauthorized', 401)
    }

    // Check if user has permission to invite users
    if (!hasPermission(session.user, Permission.CREATE_USERS)) {
      throw new PermissionError('Insufficient permissions', 'CREATE_USERS')
    }

    // Parse and validate request body
    const body = await req.json()
    const validationResult = inviteUserSchema.safeParse(body)

    if (!validationResult.success) {
      throw new ValidationError(
        `Validation failed: ${validationResult.error.errors.map(e => e.message).join(', ')}`
      )
    }

    const { email, name, role } = validationResult.data

    // Check if current user can assign the specified role
    if (!canManageRole(session.user.role, role)) {
      throw new PermissionError('Cannot assign role equal or higher than your own', 'ROLE_ASSIGNMENT')
    }

    // Check if user already exists in the organization
    const existingUser = await prisma.user.findFirst({
      where: {
        email,
        organizationId: req.organizationId
      }
    })

    if (existingUser) {
      throw new DuplicateResourceError('User with this email already exists in your organization', 'user')
    }

    // Check if there's already a pending invitation for this email (throws if exists)
    await checkExistingInvitation(email, req.organizationId)

    // Create invitation token
    const invitationResult = await createInvitationToken({
      email,
      role,
      organizationId: req.organizationId,
      invitedBy: session.user.id
    })

    if (!invitationResult.success) {
      return createErrorResponse(invitationResult.error || 'Failed to create invitation', 500)
    }

    const invitation = invitationResult.invitation!

    // Generate invitation URL
    const acceptUrl = generateInvitationUrl(invitation.token)

    // Send invitation email
    const emailResult = await sendEmailWithRetry({
      to: email,
      subject: `You're invited to join ${invitation.organizationName} on TransfactorAI CRM`,
      template: InvitationEmail({
        inviteeName: name,
        organizationName: invitation.organizationName,
        inviterName: invitation.inviterName,
        role,
        acceptUrl,
        expiresAt: invitation.expiresAt
      })
    })

    if (!emailResult.success) {
      // Log the error but don't fail the invitation creation
      console.error('Failed to send invitation email:', emailResult.error)

      return createSuccessResponse(
        {
          invitation: {
            id: invitation.id,
            email: invitation.email,
            role: invitation.role,
            expiresAt: invitation.expiresAt,
            inviterName: invitation.inviterName,
            status: 'pending'
          },
          emailSent: false,
          emailError: emailResult.error
        },
        200,
        'Invitation created but email could not be sent. You can resend it later.'
      )
    }

    return createSuccessResponse(
      {
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          expiresAt: invitation.expiresAt,
          inviterName: invitation.inviterName,
          status: 'pending'
        },
        emailSent: true
      },
      200,
      'Invitation sent successfully'
    )

  } catch (error) {
    return handleApiError(error as Error, 'Failed to create invitation')
  }
})