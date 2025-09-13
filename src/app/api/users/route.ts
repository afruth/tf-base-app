import { prisma } from '@/lib/db'
import {
  withOrganization,
  createErrorResponse,
  createPaginatedResponse
} from '@/lib/api-helpers'
import { parsePaginationParams } from '@/lib/utils'
import { hasPermission, Permission } from '@/lib/permissions'
import { auth } from '@/lib/auth'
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