import { NextRequest } from 'next/server'

/**
 * Rate limit configuration
 */
export interface RateLimitConfig {
  windowMs: number     // Time window in milliseconds
  maxRequests: number  // Maximum requests per window
  keyGenerator?: (req: NextRequest, userId?: string, organizationId?: string | null) => string
  skipSuccessfulRequests?: boolean
  skipFailedRequests?: boolean
}

/**
 * Rate limit result
 */
export interface RateLimitResult {
  success: boolean
  limit: number
  current: number
  remaining: number
  resetTime: Date
}

/**
 * Request record for tracking
 */
interface RequestRecord {
  count: number
  resetTime: number
}

/**
 * In-memory rate limiter store
 * In production, this should be replaced with Redis or similar
 */
class InMemoryStore {
  private store = new Map<string, RequestRecord>()
  private cleanupInterval: NodeJS.Timeout

  constructor() {
    // Clean up expired entries every 5 minutes
    this.cleanupInterval = setInterval(() => {
      this.cleanup()
    }, 5 * 60 * 1000)
  }

  private cleanup() {
    const now = Date.now()
    for (const [key, record] of this.store) {
      if (record.resetTime < now) {
        this.store.delete(key)
      }
    }
  }

  increment(key: string, windowMs: number): RequestRecord {
    const now = Date.now()
    const resetTime = now + windowMs

    const existing = this.store.get(key)

    if (!existing || existing.resetTime < now) {
      // First request or expired window
      const record: RequestRecord = { count: 1, resetTime }
      this.store.set(key, record)
      return record
    }

    // Increment existing count
    existing.count++
    this.store.set(key, existing)
    return existing
  }

  get(key: string): RequestRecord | null {
    const record = this.store.get(key)
    if (!record) return null

    const now = Date.now()
    if (record.resetTime < now) {
      this.store.delete(key)
      return null
    }

    return record
  }

  clear() {
    this.store.clear()
  }

  destroy() {
    clearInterval(this.cleanupInterval)
    this.clear()
  }
}

// Global store instance
const globalStore = new InMemoryStore()

/**
 * Default key generator - uses IP + user + organization
 */
export function defaultKeyGenerator(
  req: NextRequest,
  userId?: string,
  organizationId?: string | null
): string {
  const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
  const user = userId || 'anonymous'
  const org = organizationId ?? 'no-org'
  const path = new URL(req.url).pathname

  return `${ip}:${user}:${org}:${path}`
}

/**
 * IP-only key generator for public endpoints
 */
export function ipKeyGenerator(req: NextRequest): string {
  const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
  const path = new URL(req.url).pathname
  return `${ip}:${path}`
}

/**
 * Organization-only key generator
 */
export function organizationKeyGenerator(
  req: NextRequest,
  userId?: string,
  organizationId?: string | null
): string {
  const org = organizationId ?? 'no-org'
  const path = new URL(req.url).pathname
  return `org:${org}:${path}`
}

/**
 * User-only key generator
 */
export function userKeyGenerator(
  req: NextRequest,
  userId?: string
): string {
  const user = userId || 'anonymous'
  const path = new URL(req.url).pathname
  return `user:${user}:${path}`
}

/**
 * Check rate limit for a request
 */
export function checkRateLimit(
  req: NextRequest,
  config: RateLimitConfig,
  userId?: string,
  organizationId?: string | null
): RateLimitResult {
  const keyGenerator = config.keyGenerator || defaultKeyGenerator
  const key = keyGenerator(req, userId, organizationId)

  const record = globalStore.increment(key, config.windowMs)

  const success = record.count <= config.maxRequests
  const remaining = Math.max(0, config.maxRequests - record.count)
  const resetTime = new Date(record.resetTime)

  return {
    success,
    limit: config.maxRequests,
    current: record.count,
    remaining,
    resetTime
  }
}

/**
 * Get current rate limit status without incrementing
 */
export function getRateLimitStatus(
  req: NextRequest,
  config: RateLimitConfig,
  userId?: string,
  organizationId?: string | null
): RateLimitResult | null {
  const keyGenerator = config.keyGenerator || defaultKeyGenerator
  const key = keyGenerator(req, userId, organizationId)

  const record = globalStore.get(key)
  if (!record) {
    return {
      success: true,
      limit: config.maxRequests,
      current: 0,
      remaining: config.maxRequests,
      resetTime: new Date(Date.now() + config.windowMs)
    }
  }

  const success = record.count <= config.maxRequests
  const remaining = Math.max(0, config.maxRequests - record.count)
  const resetTime = new Date(record.resetTime)

  return {
    success,
    limit: config.maxRequests,
    current: record.count,
    remaining,
    resetTime
  }
}

/**
 * Predefined rate limit configurations
 */
export const rateLimitConfigs = {
  // Strict limits for authentication endpoints
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5,            // 5 attempts per 15 minutes
    keyGenerator: ipKeyGenerator
  } as RateLimitConfig,

  // Moderate limits for general API usage
  api: {
    windowMs: 60 * 1000,       // 1 minute
    maxRequests: 60,           // 60 requests per minute
    keyGenerator: defaultKeyGenerator
  } as RateLimitConfig,

  // Lenient limits for organization-scoped endpoints
  organization: {
    windowMs: 60 * 1000,       // 1 minute
    maxRequests: 100,          // 100 requests per minute per organization
    keyGenerator: organizationKeyGenerator
  } as RateLimitConfig,

  // User-specific limits
  user: {
    windowMs: 60 * 1000,       // 1 minute
    maxRequests: 30,           // 30 requests per minute per user
    keyGenerator: userKeyGenerator
  } as RateLimitConfig,

  // Public endpoint limits (more restrictive)
  public: {
    windowMs: 60 * 1000,       // 1 minute
    maxRequests: 20,           // 20 requests per minute per IP
    keyGenerator: ipKeyGenerator
  } as RateLimitConfig
}

/**
 * Create rate limit headers for response
 */
export function createRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    'X-RateLimit-Limit': result.limit.toString(),
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': Math.ceil(result.resetTime.getTime() / 1000).toString(),
    'X-RateLimit-Used': result.current.toString()
  }
}

/**
 * Cleanup function for graceful shutdown
 */
export function cleanup() {
  globalStore.destroy()
}

// Cleanup on process termination
if (typeof process !== 'undefined') {
  process.on('SIGTERM', cleanup)
  process.on('SIGINT', cleanup)
}