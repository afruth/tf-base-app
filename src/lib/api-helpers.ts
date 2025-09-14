import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { setOrganizationFromSession } from '@/lib/organization-context'
import { clearOrganizationContext } from '@/lib/db-middleware'
import { mapErrorToResponse } from '@/lib/errors'
import type { Organization } from '@prisma/client'
import {
  generateRequestId,
  RequestTimer,
  logSuccess,
  logError,
  logAuthFailure,
  logAuthorizationFailure,
  logWarning
} from '@/lib/request-logger'
import { trackError } from '@/lib/error-tracker'
import {
  checkRateLimit,
  createRateLimitHeaders,
  rateLimitConfigs,
  type RateLimitConfig
} from '@/lib/rate-limiter'

// Re-export for use in route handlers
export { rateLimitConfigs }

/**
 * Standard API error response format
 */
export interface ApiError {
  error: string
  code?: string
  details?: any
}

/**
 * Standard API success response format
 */
export interface ApiResponse<T = any> {
  data: T
  message?: string
}

/**
 * Paginated API response format
 */
export interface ApiPaginatedResponse<T = any> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

/**
 * Create a standardized error response
 */
export function createErrorResponse(
  error: string,
  status: number = 500,
  code?: string,
  details?: any
): NextResponse<ApiError> {
  return NextResponse.json(
    {
      error,
      code,
      ...(process.env.NODE_ENV === 'development' && details ? { details } : {})
    },
    { status }
  )
}

/**
 * Create a standardized success response
 */
export function createSuccessResponse<T>(
  data: T,
  status: number = 200,
  message?: string
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      data,
      ...(message ? { message } : {})
    },
    { status }
  )
}

/**
 * Create a standardized paginated response
 */
export function createPaginatedResponse<T>(
  data: T[],
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  },
  status: number = 200
): NextResponse<ApiPaginatedResponse<T>> {
  return NextResponse.json(
    {
      data,
      pagination
    },
    { status }
  )
}

/**
 * Enhanced request object with organization context
 */
export interface RequestWithOrganization extends NextRequest {
  organizationId: string | null
  organization: Organization | null
  userId: string
}

/**
 * Options for API route protection
 */
export interface ApiProtectionOptions {
  rateLimit?: RateLimitConfig | false
  requireOrganization?: boolean
}

/**
 * API route handler that requires authentication
 */
export type AuthenticatedApiHandler = (
  req: RequestWithOrganization,
  context?: any
) => Promise<NextResponse<any>>

/**
 * Higher-order function to protect API routes with authentication and organization context
 * Automatically sets organization context and provides enhanced request object
 */
export function withAuth(
  handler: AuthenticatedApiHandler
): (req: NextRequest, context?: any) => Promise<NextResponse<any>> {
  return async (req: NextRequest, context?: any) => {
    const requestId = generateRequestId()
    const timer = new RequestTimer()
    let userId: string | undefined
    let organizationId: string | null = null

    try {
      // Check authentication
      const session = await auth()

      if (!session?.user?.id) {
        const responseTime = timer.elapsed()
        logAuthFailure(req, requestId, 'No session or user ID')
        return createErrorResponse('Unauthorized', 401, 'AUTH_REQUIRED')
      }

      userId = session.user.id

      // Set organization context from session
      organizationId = await setOrganizationFromSession()

      // Create enhanced request object
      const enhancedReq = req as RequestWithOrganization
      enhancedReq.organizationId = organizationId || null
      enhancedReq.organization = null // Will be set by middleware if needed
      enhancedReq.userId = session.user.id

      // Call the actual handler
      const response = await handler(enhancedReq, context)

      // Log successful request
      const responseTime = timer.elapsed()
      logSuccess(
        req,
        requestId,
        response.status,
        responseTime,
        userId,
        organizationId
      )

      return response

    } catch (error) {
      const responseTime = timer.elapsed()

      // Track error with full context
      trackError(error, {
        requestId,
        userId,
        organizationId,
        req,
        tags: ['middleware:withAuth']
      })

      // Handle specific error types
      if (error instanceof Error) {
        if (error.message.includes('Unauthorized')) {
          logError(req, requestId, error, 403, responseTime, userId, organizationId)
          return createErrorResponse('Forbidden: Insufficient permissions', 403, 'FORBIDDEN')
        }
      }

      logError(req, requestId, error, 500, responseTime, userId, organizationId)
      return createErrorResponse(
        'Internal server error',
        500,
        'INTERNAL_ERROR',
        process.env.NODE_ENV === 'development' ? error : undefined
      )
    } finally {
      // Always clear organization context
      clearOrganizationContext()
    }
  }
}

/**
 * API route handler that requires organization membership
 */
export type OrganizationApiHandler = (
  req: RequestWithOrganization,
  context?: any
) => Promise<NextResponse<any>>

/**
 * Higher-order function to protect API routes that require organization membership
 * User must belong to an organization to access these routes
 */
export function withOrganization(
  handler: OrganizationApiHandler
): (req: NextRequest, context?: any) => Promise<NextResponse<any>> {
  return withAuth(async (authReq: RequestWithOrganization, context?: any) => {
    if (!authReq.organizationId) {
      return createErrorResponse(
        'Organization membership required',
        403,
        'ORGANIZATION_REQUIRED'
      )
    }

    return await handler(authReq, context)
  })
}

/**
 * Comprehensive API route protection with configurable options
 * Combines authentication, authorization, rate limiting, and logging
 */
export function withApiProtection(
  handler: AuthenticatedApiHandler,
  options: ApiProtectionOptions = {}
): (req: NextRequest, context?: any) => Promise<NextResponse<any>> {
  return async (req: NextRequest, context?: any) => {
    const requestId = generateRequestId()
    const timer = new RequestTimer()
    let userId: string | undefined
    let organizationId: string | null = null

    try {
      // Check authentication
      const session = await auth()

      if (!session?.user?.id) {
        const responseTime = timer.elapsed()
        logAuthFailure(req, requestId, 'No session or user ID')
        return createErrorResponse('Unauthorized', 401, 'AUTH_REQUIRED')
      }

      userId = session.user.id

      // Set organization context from session
      organizationId = await setOrganizationFromSession()

      // Check organization requirement
      if (options.requireOrganization && !organizationId) {
        const responseTime = timer.elapsed()
        logAuthorizationFailure(req, requestId, userId, organizationId, 'Organization membership required')
        return createErrorResponse(
          'Organization membership required',
          403,
          'ORGANIZATION_REQUIRED'
        )
      }

      // Check rate limiting if enabled
      let rateLimitResult
      if (options.rateLimit !== false) {
        const rateConfig = options.rateLimit || rateLimitConfigs.api
        rateLimitResult = checkRateLimit(req, rateConfig, userId, organizationId)

        if (!rateLimitResult.success) {
          const responseTime = timer.elapsed()
          logWarning(req, requestId, `Rate limit exceeded: ${rateLimitResult.current}/${rateLimitResult.limit}`, userId, organizationId)

          const response = createErrorResponse(
            'Too Many Requests',
            429,
            'RATE_LIMIT_EXCEEDED'
          )

          // Add rate limit headers
          const headers = createRateLimitHeaders(rateLimitResult)
          Object.entries(headers).forEach(([key, value]) => {
            response.headers.set(key, value)
          })

          return response
        }
      }

      // Create enhanced request object
      const enhancedReq = req as RequestWithOrganization
      enhancedReq.organizationId = organizationId || null
      enhancedReq.organization = null // Will be set by middleware if needed
      enhancedReq.userId = session.user.id

      // Call the actual handler
      const response = await handler(enhancedReq, context)

      // Add rate limit headers to successful responses
      if (rateLimitResult) {
        const headers = createRateLimitHeaders(rateLimitResult)
        Object.entries(headers).forEach(([key, value]) => {
          response.headers.set(key, value)
        })
      }

      // Log successful request
      const responseTime = timer.elapsed()
      logSuccess(
        req,
        requestId,
        response.status,
        responseTime,
        userId,
        organizationId
      )

      return response

    } catch (error) {
      const responseTime = timer.elapsed()

      // Track error with full context
      trackError(error, {
        requestId,
        userId,
        organizationId,
        req,
        tags: ['middleware:withApiProtection']
      })

      // Handle specific error types
      if (error instanceof Error) {
        if (error.message.includes('Unauthorized')) {
          logError(req, requestId, error, 403, responseTime, userId, organizationId)
          return createErrorResponse('Forbidden: Insufficient permissions', 403, 'FORBIDDEN')
        }
      }

      logError(req, requestId, error, 500, responseTime, userId, organizationId)
      return createErrorResponse(
        'Internal server error',
        500,
        'INTERNAL_ERROR',
        process.env.NODE_ENV === 'development' ? error : undefined
      )
    } finally {
      // Always clear organization context
      clearOrganizationContext()
    }
  }
}

/**
 * Parse query parameters for pagination
 */
export function parsePaginationParams(searchParams: URLSearchParams) {
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '10')))
  const offset = (page - 1) * limit

  return { page, limit, offset }
}

/**
 * Calculate pagination metadata
 */
export function calculatePagination(
  total: number,
  page: number,
  limit: number
) {
  const totalPages = Math.ceil(total / limit)

  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1
  }
}

/**
 * Validate JSON request body
 */
export async function parseRequestBody<T = any>(
  req: NextRequest
): Promise<T | null> {
  try {
    const body = await req.json()
    return body as T
  } catch (error) {
    return null
  }
}

/**
 * Validate required fields in request body
 */
export function validateRequiredFields<T extends Record<string, any>>(
  data: T,
  requiredFields: (keyof T)[]
): { isValid: boolean; missingFields: string[] } {
  const missingFields: string[] = []

  for (const field of requiredFields) {
    if (data[field] === undefined || data[field] === null || data[field] === '') {
      missingFields.push(String(field))
    }
  }

  return {
    isValid: missingFields.length === 0,
    missingFields
  }
}

/**
 * Enhanced error handler that uses structured error classes
 */
export function handleApiError(error: Error, fallbackMessage: string = 'An error occurred'): NextResponse<ApiError> {
  console.error('API Error:', error)

  const { status, code } = mapErrorToResponse(error)

  return createErrorResponse(error.message || fallbackMessage, status, code)
}

/**
 * Handle common CRUD operations with proper error handling
 */
export class ApiCrudHelper {
  /**
   * Handle GET requests with optional filtering and pagination
   */
  static async handleGet<T>(
    operation: () => Promise<T>,
    errorMessage: string = 'Failed to fetch data'
  ): Promise<NextResponse<ApiResponse<T> | ApiError>> {
    try {
      const data = await operation()
      return createSuccessResponse(data)
    } catch (error) {
      console.error(`[GET Error] ${errorMessage}:`, error)
      return createErrorResponse(errorMessage, 500)
    }
  }

  /**
   * Handle POST requests with validation
   */
  static async handlePost<T>(
    operation: () => Promise<T>,
    successMessage?: string
  ): Promise<NextResponse<ApiResponse<T> | ApiError>> {
    try {
      const data = await operation()
      return createSuccessResponse(data, 201, successMessage)
    } catch (error) {
      console.error('[POST Error]:', error)

      // Handle specific Prisma errors
      if (error instanceof Error && error.message.includes('Unique constraint')) {
        return createErrorResponse('Resource already exists', 409, 'DUPLICATE_RESOURCE')
      }

      // Pass through the original error message for validation errors
      if (error instanceof Error) {
        return createErrorResponse(error.message, 400)
      }

      return createErrorResponse('Failed to create resource', 500)
    }
  }

  /**
   * Handle PUT/PATCH requests with validation
   */
  static async handleUpdate<T>(
    operation: () => Promise<T>,
    successMessage?: string
  ): Promise<NextResponse<ApiResponse<T> | ApiError>> {
    try {
      const data = await operation()
      return createSuccessResponse(data, 200, successMessage)
    } catch (error) {
      console.error('[UPDATE Error]:', error)

      if (error instanceof Error && error.message.includes('Record to update not found')) {
        return createErrorResponse('Resource not found', 404, 'NOT_FOUND')
      }

      // Pass through the original error message for validation errors
      if (error instanceof Error) {
        return createErrorResponse(error.message, 400)
      }

      return createErrorResponse('Failed to update resource', 500)
    }
  }

  /**
   * Handle DELETE requests
   */
  static async handleDelete(
    operation: () => Promise<void>,
    successMessage: string = 'Resource deleted successfully'
  ): Promise<NextResponse<ApiResponse<{ success: boolean }> | ApiError>> {
    try {
      await operation()
      return createSuccessResponse({ success: true }, 200, successMessage)
    } catch (error) {
      console.error('[DELETE Error]:', error)

      if (error instanceof Error && error.message.includes('Record to delete does not exist')) {
        return createErrorResponse('Resource not found', 404, 'NOT_FOUND')
      }

      return createErrorResponse('Failed to delete resource', 500)
    }
  }
}