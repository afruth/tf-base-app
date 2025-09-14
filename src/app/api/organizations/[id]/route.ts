import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { withAuth, createErrorResponse, createSuccessResponse } from '@/lib/api-helpers'
import { updateOrganizationSchema } from '@/lib/validations'
import { hasPermission, Permission } from '@/lib/permissions'
import { trackError } from '@/lib/error-tracker'
import { auth } from '@/lib/auth'

interface RouteContext {
  params: {
    id: string
  }
}

/**
 * PUT /api/organizations/[id]
 * Update organization information
 * Requires: ADMIN role with MANAGE_ORGANIZATION permission
 */
export const PUT = withAuth(async (req: NextRequest, context: RouteContext) => {
  try {
    const { params } = context
    const organizationId = params.id

    // Get user from session
    const session = await auth()
    if (!session?.user) {
      return createErrorResponse('Unauthorized', 401)
    }

    const currentUser = session.user

    // Check permissions - only ADMIN users can manage organization
    if (!hasPermission(currentUser, Permission.MANAGE_ORGANIZATION)) {
      return createErrorResponse(
        'You do not have permission to manage organization settings',
        403,
        'INSUFFICIENT_PERMISSIONS'
      )
    }

    // Ensure user can only update their own organization
    if (currentUser.organizationId !== organizationId) {
      return createErrorResponse(
        'You can only update your own organization',
        403,
        'ORGANIZATION_MISMATCH'
      )
    }

    // Parse and validate request body
    const body = await req.json()
    const validation = updateOrganizationSchema.safeParse(body)

    if (!validation.success) {
      return createErrorResponse(
        'Invalid request data',
        400,
        'VALIDATION_ERROR',
        validation.error.issues
      )
    }

    const updateData = validation.data

    // Check domain uniqueness if domain is being updated
    if (updateData.domain) {
      const existingOrg = await prisma.organization.findFirst({
        where: {
          domain: updateData.domain,
          NOT: {
            id: organizationId
          }
        }
      })

      if (existingOrg) {
        return createErrorResponse(
          'An organization with this domain already exists',
          409,
          'DOMAIN_TAKEN'
        )
      }
    }

    // Update the organization
    const updatedOrganization = await prisma.organization.update({
      where: {
        id: organizationId
      },
      data: updateData
    })

    return createSuccessResponse(
      updatedOrganization,
      200,
      'Organization updated successfully'
    )

  } catch (error) {
    // Track error with context
    trackError(error, {
      req,
      tags: ['api:organizations', 'method:PUT'],
      context: { organizationId: context.params?.id }
    })

    // Handle specific Prisma errors
    if (error instanceof Error) {
      if (error.message.includes('Record to update not found')) {
        return createErrorResponse('Organization not found', 404, 'NOT_FOUND')
      }
    }

    return createErrorResponse(
      'Failed to update organization',
      500,
      'INTERNAL_ERROR'
    )
  }
})

/**
 * GET /api/organizations/[id]
 * Get organization by ID
 * Requires: Valid session and organization access
 */
export const GET = withAuth(async (req: NextRequest, context: RouteContext) => {
  try {
    const { params } = context
    const organizationId = params.id

    // Get user from session
    const session = await auth()
    if (!session?.user) {
      return createErrorResponse('Unauthorized', 401)
    }

    const currentUser = session.user

    // Ensure user can only access their own organization
    if (currentUser.organizationId !== organizationId) {
      return createErrorResponse(
        'You can only access your own organization',
        403,
        'ORGANIZATION_MISMATCH'
      )
    }

    // Fetch organization
    const organization = await prisma.organization.findUnique({
      where: {
        id: organizationId
      }
    })

    if (!organization) {
      return createErrorResponse('Organization not found', 404, 'NOT_FOUND')
    }

    return createSuccessResponse(organization)

  } catch (error) {
    trackError(error, {
      req,
      tags: ['api:organizations', 'method:GET'],
      context: { organizationId: context.params?.id }
    })

    return createErrorResponse(
      'Failed to fetch organization',
      500,
      'INTERNAL_ERROR'
    )
  }
})