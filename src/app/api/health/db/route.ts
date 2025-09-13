import { createSuccessResponse, createErrorResponse } from '@/lib/api-helpers'
import { prisma } from '@/lib/db'

/**
 * Database health check endpoint
 * Tests database connectivity and basic operations
 */
export async function GET() {
  const startTime = Date.now()

  try {
    // Test basic database connectivity
    await prisma.$queryRaw`SELECT 1 as test`

    // Test table access (using a simple query)
    const userCount = await prisma.user.count()
    const orgCount = await prisma.organization.count()

    const responseTime = Date.now() - startTime

    const healthData = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: {
        status: 'connected',
        responseTime,
        tables: {
          users: userCount,
          organizations: orgCount
        }
      }
    }

    return createSuccessResponse(healthData)

  } catch (error) {
    const responseTime = Date.now() - startTime

    const healthData = {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      database: {
        status: 'error',
        responseTime,
        error: error instanceof Error ? error.message : 'Unknown database error'
      }
    }

    return createErrorResponse(
      'Database health check failed',
      503,
      'DATABASE_UNHEALTHY',
      healthData
    )
  }
}