import { NextRequest } from 'next/server'

/**
 * Log levels for different types of events
 */
export enum LogLevel {
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
  DEBUG = 'debug'
}

/**
 * Request log entry structure
 */
export interface RequestLogEntry {
  timestamp: string
  requestId: string
  method: string
  path: string
  userId?: string
  organizationId?: string | null
  userAgent?: string
  ip?: string
  responseTime?: number
  statusCode?: number
  level: LogLevel
  message?: string
  error?: any
}

/**
 * Generate a unique request ID for correlation
 */
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}

/**
 * Get client IP address from request headers
 */
export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for')
  const real = req.headers.get('x-real-ip')
  const cloudflare = req.headers.get('cf-connecting-ip')

  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  if (real) {
    return real.trim()
  }
  if (cloudflare) {
    return cloudflare.trim()
  }

  return 'unknown' // IP not directly available in NextRequest
}

/**
 * Extract relevant path without query parameters for cleaner logs
 */
export function getCleanPath(req: NextRequest): string {
  const url = new URL(req.url)
  return url.pathname
}

/**
 * Create a base log entry from request
 */
export function createBaseLogEntry(
  req: NextRequest,
  requestId: string,
  userId?: string,
  organizationId?: string | null
): Omit<RequestLogEntry, 'level' | 'responseTime' | 'statusCode'> {
  return {
    timestamp: new Date().toISOString(),
    requestId,
    method: req.method,
    path: getCleanPath(req),
    userId,
    organizationId,
    userAgent: req.headers.get('user-agent') || 'unknown',
    ip: getClientIp(req)
  }
}

/**
 * Log an API request with specified level and details
 */
export function logRequest(
  entry: RequestLogEntry,
  additionalData?: Record<string, any>
) {
  const logData = {
    ...entry,
    ...additionalData
  }

  // Format the log message
  const logMessage = `[${entry.level.toUpperCase()}] ${entry.method} ${entry.path}${
    entry.responseTime ? ` - ${entry.responseTime}ms` : ''
  }${entry.statusCode ? ` - ${entry.statusCode}` : ''}${
    entry.userId ? ` - User: ${entry.userId}` : ''
  }${entry.organizationId ? ` - Org: ${entry.organizationId}` : ''}`

  // In development, log to console with structured data
  if (process.env.NODE_ENV === 'development') {
    switch (entry.level) {
      case LogLevel.ERROR:
        console.error(logMessage, logData)
        break
      case LogLevel.WARN:
        console.warn(logMessage, logData)
        break
      case LogLevel.DEBUG:
        console.debug(logMessage, logData)
        break
      default:
        console.log(logMessage, logData)
    }
  } else {
    // In production, output structured JSON logs
    console.log(JSON.stringify({
      message: logMessage,
      ...logData
    }))
  }
}

/**
 * Log successful API request
 */
export function logSuccess(
  req: NextRequest,
  requestId: string,
  statusCode: number,
  responseTime: number,
  userId?: string,
  organizationId?: string | null,
  message?: string
) {
  const entry: RequestLogEntry = {
    ...createBaseLogEntry(req, requestId, userId, organizationId),
    level: LogLevel.INFO,
    statusCode,
    responseTime,
    message
  }

  logRequest(entry)
}

/**
 * Log API request error
 */
export function logError(
  req: NextRequest,
  requestId: string,
  error: any,
  statusCode: number,
  responseTime: number,
  userId?: string,
  organizationId?: string | null
) {
  const entry: RequestLogEntry = {
    ...createBaseLogEntry(req, requestId, userId, organizationId),
    level: LogLevel.ERROR,
    statusCode,
    responseTime,
    message: error instanceof Error ? error.message : 'Unknown error',
    error: process.env.NODE_ENV === 'development' ? error : undefined
  }

  logRequest(entry)
}

/**
 * Log warning for API request
 */
export function logWarning(
  req: NextRequest,
  requestId: string,
  message: string,
  userId?: string,
  organizationId?: string | null
) {
  const entry: RequestLogEntry = {
    ...createBaseLogEntry(req, requestId, userId, organizationId),
    level: LogLevel.WARN,
    message
  }

  logRequest(entry)
}

/**
 * Log authentication failure
 */
export function logAuthFailure(
  req: NextRequest,
  requestId: string,
  reason: string
) {
  const entry: RequestLogEntry = {
    ...createBaseLogEntry(req, requestId),
    level: LogLevel.WARN,
    statusCode: 401,
    message: `Authentication failed: ${reason}`
  }

  logRequest(entry)
}

/**
 * Log authorization failure
 */
export function logAuthorizationFailure(
  req: NextRequest,
  requestId: string,
  userId: string,
  organizationId: string | null,
  reason: string
) {
  const entry: RequestLogEntry = {
    ...createBaseLogEntry(req, requestId, userId, organizationId),
    level: LogLevel.WARN,
    statusCode: 403,
    message: `Authorization failed: ${reason}`
  }

  logRequest(entry)
}

/**
 * Performance monitoring helper
 */
export class RequestTimer {
  private startTime: number

  constructor() {
    this.startTime = Date.now()
  }

  elapsed(): number {
    return Date.now() - this.startTime
  }

  /**
   * Check if request is taking longer than expected and log warning
   */
  checkPerformance(
    req: NextRequest,
    requestId: string,
    thresholdMs: number = 5000,
    userId?: string,
    organizationId?: string | null
  ) {
    const elapsed = this.elapsed()
    if (elapsed > thresholdMs) {
      logWarning(
        req,
        requestId,
        `Slow request detected: ${elapsed}ms (threshold: ${thresholdMs}ms)`,
        userId,
        organizationId
      )
    }
  }
}

/**
 * Sanitize sensitive data from logs
 */
export function sanitizeLogData<T extends Record<string, any>>(
  data: T,
  sensitiveFields: string[] = ['password', 'token', 'secret', 'key', 'authorization']
): T {
  const sanitized = { ...data }

  for (const field of sensitiveFields) {
    if (field in sanitized) {
      (sanitized as Record<string, unknown>)[field] = '***REDACTED***'
    }
  }

  return sanitized
}