import { createSuccessResponse } from '@/lib/api-helpers'

/**
 * Basic health check endpoint
 * Returns application status and basic system information
 */
export async function GET() {
  const healthData = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '1.0.0',
    services: {
      api: 'operational',
      auth: 'operational'
    }
  }

  return createSuccessResponse(healthData)
}