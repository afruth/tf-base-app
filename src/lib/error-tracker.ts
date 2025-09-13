import { NextRequest } from 'next/server'

/**
 * Error categories for classification
 */
export enum ErrorCategory {
  AUTHENTICATION = 'authentication',
  AUTHORIZATION = 'authorization',
  VALIDATION = 'validation',
  DATABASE = 'database',
  EXTERNAL_API = 'external_api',
  RATE_LIMIT = 'rate_limit',
  INTERNAL = 'internal',
  BUSINESS_LOGIC = 'business_logic'
}

/**
 * Error severity levels
 */
export enum ErrorSeverity {
  LOW = 'low',           // Minor issues, expected errors
  MEDIUM = 'medium',     // Unexpected errors that don't break functionality
  HIGH = 'high',         // Errors that break functionality
  CRITICAL = 'critical'  // System-wide issues, data corruption
}

/**
 * Structured error entry
 */
export interface ErrorEntry {
  timestamp: string
  errorId: string
  requestId?: string
  category: ErrorCategory
  severity: ErrorSeverity
  message: string
  stack?: string
  userId?: string
  organizationId?: string | null
  path?: string
  method?: string
  userAgent?: string
  ip?: string
  additionalContext?: Record<string, any>
  tags?: string[]
}

/**
 * Error analysis result
 */
export interface ErrorAnalysis {
  category: ErrorCategory
  severity: ErrorSeverity
  isRetryable: boolean
  suggestedAction?: string
}

/**
 * Generate unique error ID
 */
export function generateErrorId(): string {
  return `err_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}

/**
 * Analyze error and determine category/severity
 */
export function analyzeError(error: any): ErrorAnalysis {
  const errorMessage = error instanceof Error ? error.message : String(error)
  const errorStack = error instanceof Error ? error.stack : undefined
  const errorName = error instanceof Error ? error.name : 'Unknown'

  // Authentication errors
  if (errorMessage.includes('Unauthorized') ||
      errorMessage.includes('Invalid token') ||
      errorMessage.includes('Authentication failed')) {
    return {
      category: ErrorCategory.AUTHENTICATION,
      severity: ErrorSeverity.LOW,
      isRetryable: false,
      suggestedAction: 'User needs to log in again'
    }
  }

  // Authorization errors
  if (errorMessage.includes('Forbidden') ||
      errorMessage.includes('Access denied') ||
      errorMessage.includes('Insufficient permissions')) {
    return {
      category: ErrorCategory.AUTHORIZATION,
      severity: ErrorSeverity.LOW,
      isRetryable: false,
      suggestedAction: 'Check user permissions'
    }
  }

  // Validation errors
  if (errorMessage.includes('Validation') ||
      errorMessage.includes('Invalid input') ||
      errorMessage.includes('Required field') ||
      errorName === 'ValidationError') {
    return {
      category: ErrorCategory.VALIDATION,
      severity: ErrorSeverity.LOW,
      isRetryable: false,
      suggestedAction: 'Fix input data and retry'
    }
  }

  // Database errors
  if (errorMessage.includes('Prisma') ||
      errorMessage.includes('Database') ||
      errorMessage.includes('Unique constraint') ||
      errorMessage.includes('Foreign key constraint') ||
      errorMessage.includes('Connection') ||
      errorName === 'PrismaClientKnownRequestError') {

    // Determine severity based on type
    if (errorMessage.includes('Unique constraint') ||
        errorMessage.includes('Foreign key constraint')) {
      return {
        category: ErrorCategory.DATABASE,
        severity: ErrorSeverity.LOW,
        isRetryable: false,
        suggestedAction: 'Check data integrity rules'
      }
    }

    if (errorMessage.includes('Connection') ||
        errorMessage.includes('timeout')) {
      return {
        category: ErrorCategory.DATABASE,
        severity: ErrorSeverity.HIGH,
        isRetryable: true,
        suggestedAction: 'Check database connectivity and retry'
      }
    }

    return {
      category: ErrorCategory.DATABASE,
      severity: ErrorSeverity.MEDIUM,
      isRetryable: true,
      suggestedAction: 'Review database operation and retry'
    }
  }

  // Rate limiting errors
  if (errorMessage.includes('Rate limit') ||
      errorMessage.includes('Too many requests')) {
    return {
      category: ErrorCategory.RATE_LIMIT,
      severity: ErrorSeverity.LOW,
      isRetryable: true,
      suggestedAction: 'Wait before retrying'
    }
  }

  // External API errors
  if (errorMessage.includes('fetch') ||
      errorMessage.includes('HTTP') ||
      errorMessage.includes('Network')) {
    return {
      category: ErrorCategory.EXTERNAL_API,
      severity: ErrorSeverity.MEDIUM,
      isRetryable: true,
      suggestedAction: 'Check external service status and retry'
    }
  }

  // Default to internal error
  return {
    category: ErrorCategory.INTERNAL,
    severity: ErrorSeverity.HIGH,
    isRetryable: false,
    suggestedAction: 'Investigation required'
  }
}

/**
 * Extract relevant context from request
 */
export function extractRequestContext(req: NextRequest): Record<string, any> {
  return {
    method: req.method,
    path: new URL(req.url).pathname,
    userAgent: req.headers.get('user-agent'),
    ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
    contentType: req.headers.get('content-type'),
    referer: req.headers.get('referer')
  }
}

/**
 * Create error entry with full context
 */
export function createErrorEntry(
  error: any,
  options: {
    requestId?: string
    userId?: string
    organizationId?: string | null
    req?: NextRequest
    additionalContext?: Record<string, any>
    tags?: string[]
  } = {}
): ErrorEntry {
  const analysis = analyzeError(error)
  const errorId = generateErrorId()

  const entry: ErrorEntry = {
    timestamp: new Date().toISOString(),
    errorId,
    requestId: options.requestId,
    category: analysis.category,
    severity: analysis.severity,
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
    userId: options.userId,
    organizationId: options.organizationId,
    additionalContext: options.additionalContext,
    tags: options.tags
  }

  // Add request context if available
  if (options.req) {
    const requestContext = extractRequestContext(options.req)
    entry.path = requestContext.path
    entry.method = requestContext.method
    entry.userAgent = requestContext.userAgent
    entry.ip = requestContext.ip
  }

  return entry
}

/**
 * Log error with structured data
 */
export function logError(errorEntry: ErrorEntry) {
  const logLevel = getSeverityLogLevel(errorEntry.severity)
  const logMessage = `[${errorEntry.category.toUpperCase()}] ${errorEntry.message}`

  // Create log data without sensitive information
  const logData = {
    ...errorEntry,
    stack: process.env.NODE_ENV === 'development' ? errorEntry.stack : undefined
  }

  // Log based on environment
  if (process.env.NODE_ENV === 'development') {
    switch (logLevel) {
      case 'error':
        console.error(logMessage, logData)
        break
      case 'warn':
        console.warn(logMessage, logData)
        break
      default:
        console.log(logMessage, logData)
    }
  } else {
    // In production, output structured JSON logs
    console.log(JSON.stringify({
      level: logLevel,
      ...logData,
      message: logMessage
    }))
  }
}

/**
 * Convert severity to log level
 */
function getSeverityLogLevel(severity: ErrorSeverity): string {
  switch (severity) {
    case ErrorSeverity.CRITICAL:
    case ErrorSeverity.HIGH:
      return 'error'
    case ErrorSeverity.MEDIUM:
      return 'warn'
    case ErrorSeverity.LOW:
    default:
      return 'info'
  }
}

/**
 * Track and log an error with full analysis
 */
export function trackError(
  error: any,
  options: {
    requestId?: string
    userId?: string
    organizationId?: string | null
    req?: NextRequest
    additionalContext?: Record<string, any>
    tags?: string[]
  } = {}
): ErrorEntry {
  const errorEntry = createErrorEntry(error, options)
  logError(errorEntry)

  // In production, you might want to send this to an external service
  if (process.env.NODE_ENV === 'production') {
    // TODO: Send to external error tracking service (Sentry, Bugsnag, etc.)
    sendToExternalService(errorEntry)
  }

  return errorEntry
}

/**
 * Send error to external monitoring service
 * This is a placeholder for production error tracking integration
 */
function sendToExternalService(errorEntry: ErrorEntry) {
  // Placeholder for external service integration
  // Examples:
  // - Sentry.captureException()
  // - Bugsnag.notify()
  // - Custom analytics endpoint

  if (process.env.ERROR_TRACKING_ENDPOINT) {
    // Example: Send to custom endpoint
    fetch(process.env.ERROR_TRACKING_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(errorEntry)
    }).catch(err => {
      console.error('Failed to send error to external service:', err)
    })
  }
}

/**
 * Create error context tags based on conditions
 */
export function createErrorTags(
  error: any,
  userId?: string,
  organizationId?: string | null,
  additionalTags: string[] = []
): string[] {
  const tags = [...additionalTags]

  if (userId) tags.push(`user:${userId}`)
  if (organizationId) tags.push(`org:${organizationId}`)

  // Add error-specific tags
  if (error instanceof Error) {
    tags.push(`error_type:${error.name}`)

    if (error.stack?.includes('node_modules')) {
      tags.push('source:dependency')
    } else {
      tags.push('source:application')
    }
  }

  return tags
}

/**
 * Error boundary utility for catching and tracking errors
 */
export function withErrorTracking<T extends any[], R>(
  fn: (...args: T) => Promise<R>,
  context: {
    operation: string
    userId?: string
    organizationId?: string | null
    req?: NextRequest
  }
) {
  return async (...args: T): Promise<R> => {
    try {
      return await fn(...args)
    } catch (error) {
      trackError(error, {
        ...context,
        tags: ['operation:' + context.operation]
      })
      throw error // Re-throw to maintain error flow
    }
  }
}