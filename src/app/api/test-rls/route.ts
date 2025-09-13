import { NextRequest } from 'next/server'
import { withAuth, createSuccessResponse, createErrorResponse } from '@/lib/api-helpers'
import { prisma } from '@/lib/db'

/**
 * Test API route to verify Row-Level Security implementation
 * This endpoint tests that users can only see users from their own organization
 */
export const GET = withAuth(async (req) => {
  try {
    // This query should be automatically filtered by the middleware
    // to only return users from the current user's organization
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        organizationId: true,
        organization: {
          select: {
            name: true,
            domain: true
          }
        }
      }
    })

    return createSuccessResponse({
      message: 'RLS Test - Users from your organization',
      currentUser: {
        id: req.userId,
        organizationId: req.organizationId
      },
      users: users,
      totalUsers: users.length
    })

  } catch (error) {
    console.error('[Test RLS Error]:', error)
    throw error
  }
})

/**
 * Test POST endpoint to verify organization context is set for create operations
 */
export const POST = withAuth(async (req) => {
  const body = await req.json()
  const { testName } = body

  if (!testName) {
    return createErrorResponse('testName is required', 400)
  }

  try {
    // Create a test user - should automatically get the current organization
    const testUser = await prisma.user.create({
      data: {
        email: `test-${Date.now()}@${req.organizationId || 'example'}.com`,
        password: 'test-password-hash',
        name: testName,
        // Note: We're NOT setting organizationId here
        // The middleware should automatically inject it
      },
      include: {
        organization: true
      }
    })

    return createSuccessResponse({
      message: 'Test user created with automatic organization assignment',
      testUser: {
        id: testUser.id,
        email: testUser.email,
        name: testUser.name,
        organizationId: testUser.organizationId,
        organization: testUser.organization
      },
      currentUserOrganization: req.organizationId
    }, 201)

  } catch (error) {
    console.error('[Test RLS POST Error]:', error)
    throw error
  }
})