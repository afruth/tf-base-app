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

    // Check if user has permission to view users
    if (!hasPermission(session.user, Permission.VIEW_USERS)) {
      return createErrorResponse('Insufficient permissions', 403)
    }

    const { searchParams } = new URL(req.url)
    const { page, limit, offset } = parsePaginationParams(searchParams)

    // Get search and filter parameters
    const search = searchParams.get('search') || ''
    const roleFilter = searchParams.get('role') || ''
    const statusFilter = searchParams.get('status') || ''

    // Build where clause for filtering
    interface WhereClause {
      organizationId: string | null
      OR?: Array<{
        name?: { contains: string; mode: 'insensitive' }
        email?: { contains: string; mode: 'insensitive' }
      }>
      role?: string
      isActive?: boolean
    }

    const where: WhereClause = {
      organizationId: req.organizationId
    }

    // Add search filter (name or email)
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ]
    }

    // Add role filter
    if (roleFilter && roleFilter !== 'all') {
      where.role = roleFilter.toUpperCase()
    }

    // Add status filter
    if (statusFilter && statusFilter !== 'all') {
      where.isActive = statusFilter === 'active'
    }

    // Get total count for pagination
    const total = await prisma.user.count({ where })

    // Fetch users with pagination
    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        organizationId: true
      },
      orderBy: [
        { createdAt: 'desc' }
      ],
      skip: offset,
      take: limit
    })

    return createPaginatedResponse(
      users,
      {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    )

  } catch (error) {
    console.error('Error fetching users:', error)
    return createErrorResponse(
      'Failed to fetch users',
      500,
      'FETCH_USERS_ERROR'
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

      return createErrorResponse(
        'Invitation created but email could not be sent. You can resend it from the invitations page.',
        500
      )
    }

    return createSuccessResponse(
      {
        invitation: {
          id: invitation.id,
          email: invitation.email,
          name,
          role: invitation.role,
          expiresAt: invitation.expiresAt,
          inviterName: invitation.inviterName,
          status: 'pending',
          createdAt: invitation.createdAt
        },
        emailSent: true
      },
      200,
      'User invitation sent successfully'
    )

  } catch (error) {
    return handleApiError(error as Error, 'Failed to send invitation')
  }
})