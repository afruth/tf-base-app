import {
  withApiProtection,
  createSuccessResponse,
  type RequestWithOrganization,
  rateLimitConfigs
} from '@/lib/api-helpers'
// import { userKeyGenerator } from '@/lib/rate-limiter' // Used in commented examples below

/**
 * Example API route demonstrating the new protection patterns
 * This endpoint shows how to use:
 * - Authentication
 * - Organization membership requirement
 * - Rate limiting
 * - Request logging
 * - Error tracking
 */
async function handleGet(req: RequestWithOrganization) {
  // Access user and organization information from the enhanced request object
  const { userId, organizationId } = req

  // Example of accessing query parameters
  const { searchParams } = new URL(req.url)
  const message = searchParams.get('message') || 'Hello from protected API!'

  // Example response with user context
  const responseData = {
    message,
    user: {
      id: userId,
      organizationId
    },
    timestamp: new Date().toISOString(),
    requestInfo: {
      method: req.method,
      path: new URL(req.url).pathname
    }
  }

  return createSuccessResponse(responseData)
}

/**
 * Example API route with comprehensive protection
 * - Requires authentication (user must be logged in)
 * - Requires organization membership
 * - Uses standard API rate limiting (60 requests per minute)
 * - Includes automatic request logging and error tracking
 */
export const GET = withApiProtection(handleGet, {
  requireOrganization: true,           // Requires organization membership
  rateLimit: rateLimitConfigs.api      // Uses standard API rate limiting
})

// Alternative examples for different protection levels:

/**
 * Example with custom rate limiting
 */
// export const GET = withApiProtection(handleGet, {
//   requireOrganization: true,
//   rateLimit: {
//     windowMs: 60 * 1000,    // 1 minute window
//     maxRequests: 30,        // 30 requests per minute
//     keyGenerator: userKeyGenerator // Rate limit per user
//   }
// })

/**
 * Example with no rate limiting
 */
// export const GET = withApiProtection(handleGet, {
//   requireOrganization: true,
//   rateLimit: false  // Disable rate limiting
// })

/**
 * Example with organization-only requirement (no individual user rate limiting)
 */
// export const GET = withApiProtection(handleGet, {
//   requireOrganization: true,
//   rateLimit: rateLimitConfigs.organization
// })