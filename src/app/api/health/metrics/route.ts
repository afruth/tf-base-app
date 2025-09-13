import { createSuccessResponse, withAuth, type RequestWithOrganization } from '@/lib/api-helpers'
import { prisma } from '@/lib/db'

/**
 * System metrics endpoint (protected)
 * Returns detailed system metrics for monitoring
 */
async function getMetrics() {
  const startTime = Date.now()

  try {
    // Database metrics
    const [
      userCount,
      orgCount,
      // Add other entity counts as they are implemented
      // dealCount,
      // clientCompanyCount
    ] = await Promise.all([
      prisma.user.count(),
      prisma.organization.count(),
      // prisma.deal.count(),
      // prisma.clientCompany.count()
    ])

    // System metrics
    const memoryUsage = process.memoryUsage()
    const cpuUsage = process.cpuUsage()

    const responseTime = Date.now() - startTime

    const metrics = {
      timestamp: new Date().toISOString(),
      system: {
        uptime: process.uptime(),
        memory: {
          rss: memoryUsage.rss,
          heapTotal: memoryUsage.heapTotal,
          heapUsed: memoryUsage.heapUsed,
          external: memoryUsage.external
        },
        cpu: {
          user: cpuUsage.user,
          system: cpuUsage.system
        },
        environment: process.env.NODE_ENV,
        nodeVersion: process.version
      },
      database: {
        responseTime,
        entities: {
          users: userCount,
          organizations: orgCount,
          // deals: dealCount,
          // clientCompanies: clientCompanyCount
        }
      },
      api: {
        version: process.env.npm_package_version || '1.0.0',
        environment: process.env.NODE_ENV || 'development'
      }
    }

    return createSuccessResponse(metrics)

  } catch (error) {
    const responseTime = Date.now() - startTime

    return createSuccessResponse({
      timestamp: new Date().toISOString(),
      error: 'Failed to collect metrics',
      responseTime,
      details: error instanceof Error ? error.message : 'Unknown error'
    }, 500)
  }
}

export const GET = withAuth(getMetrics)