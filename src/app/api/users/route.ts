import { prisma } from '@/lib/db'
import {
  withOrganization,
  createErrorResponse,
  createPaginatedResponse,
  ApiCrudHelper
} from '@/lib/api-helpers'
import { parsePaginationParams } from '@/lib/utils'
import { hasPermission, Permission, canManageRole } from '@/lib/permissions'
import { auth } from '@/lib/auth'
import { createUserSchema } from '@/lib/validations'
import { hashPassword } from '@/lib/server-utils'
import type { RequestWithOrganization } from '@/lib/api-helpers'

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
  return ApiCrudHelper.handlePost(
    async () => {
      // Get current user session for permission check
      const session = await auth()
      if (!session?.user) {
        throw new Error('Unauthorized')
      }

      // Check if user has permission to create users
      if (!hasPermission(session.user, Permission.CREATE_USERS)) {
        throw new Error('Insufficient permissions')
      }

      // Parse and validate request body
      const body = await req.json()
      const validationResult = createUserSchema.safeParse(body)

      if (!validationResult.success) {
        throw new Error(`Validation failed: ${validationResult.error.errors.map(e => e.message).join(', ')}`)
      }

      const userData = validationResult.data

      // Check if current user can assign the specified role
      if (!canManageRole(session.user.role, userData.role)) {
        throw new Error('Cannot assign role equal or higher than your own')
      }

      // Check if email is already taken in the organization
      const existingUser = await prisma.user.findFirst({
        where: {
          email: userData.email,
          organizationId: req.organizationId
        }
      })

      if (existingUser) {
        throw new Error('Email address is already in use')
      }

      // Generate a temporary password (in real app, you'd send an invitation email)
      const temporaryPassword = Math.random().toString(36).slice(-12) + 'A1!'
      const hashedPassword = await hashPassword(temporaryPassword)

      // Create the user
      const newUser = await prisma.user.create({
        data: {
          name: userData.name,
          email: userData.email,
          password: hashedPassword,
          role: userData.role,
          isActive: userData.isActive,
          organizationId: req.organizationId,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
          organizationId: true
        }
      })

      return {
        user: newUser,
        temporaryPassword // In production, this would be sent via email instead
      }
    },
    'User created successfully'
  )
})