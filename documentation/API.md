# API Documentation

## API Architecture
- **Framework**: Next.js API Routes
- **Authentication**: NextAuth.js with JWT tokens
- **Database**: Prisma ORM with SQLite (Row-Level Security implemented)
- **Validation**: Zod schemas with comprehensive error handling
- **Logging**: Structured request/response logging with correlation IDs
- **Rate Limiting**: Per-organization and per-user rate limiting
- **Error Tracking**: Centralized error analysis and categorization

## API Protection Middleware

### `withAuth(handler)` - Basic Authentication
Provides basic authentication and logging:
- Session validation
- Organization context setup
- Request/response logging
- Error tracking

### `withOrganization(handler)` - Organization Required
Extends `withAuth` with organization membership requirement:
- Requires user to belong to an organization
- Enforces organization-scoped data access

### `withApiProtection(handler, options)` - Comprehensive Protection
Full-featured API protection with configurable options:

```typescript
// Example usage
export const GET = withApiProtection(handleGet, {
  requireOrganization: true,           // Requires organization membership
  rateLimit: rateLimitConfigs.api      // Rate limiting configuration
})
```

**Available Options:**
```typescript
interface ApiProtectionOptions {
  rateLimit?: RateLimitConfig | false    // Rate limiting config or disabled
  requireOrganization?: boolean          // Require organization membership
}
```

## Rate Limiting

### Predefined Rate Limit Configurations

#### Authentication Endpoints
```typescript
rateLimitConfigs.auth = {
  windowMs: 15 * 60 * 1000,  // 15 minutes
  maxRequests: 5,            // 5 attempts per 15 minutes
  keyGenerator: ipKeyGenerator
}
```

#### General API Endpoints
```typescript
rateLimitConfigs.api = {
  windowMs: 60 * 1000,       // 1 minute
  maxRequests: 60,           // 60 requests per minute
  keyGenerator: defaultKeyGenerator  // IP + User + Organization + Path
}
```

#### Organization-scoped Endpoints
```typescript
rateLimitConfigs.organization = {
  windowMs: 60 * 1000,       // 1 minute
  maxRequests: 100,          // 100 requests per minute per organization
  keyGenerator: organizationKeyGenerator
}
```

#### User-specific Endpoints
```typescript
rateLimitConfigs.user = {
  windowMs: 60 * 1000,       // 1 minute
  maxRequests: 30,           // 30 requests per minute per user
  keyGenerator: userKeyGenerator
}
```

#### Public Endpoints
```typescript
rateLimitConfigs.public = {
  windowMs: 60 * 1000,       // 1 minute
  maxRequests: 20,           // 20 requests per minute per IP
  keyGenerator: ipKeyGenerator
}
```

### Rate Limit Headers
All rate-limited responses include these headers:
- `X-RateLimit-Limit`: Maximum requests allowed
- `X-RateLimit-Remaining`: Remaining requests in current window
- `X-RateLimit-Reset`: Unix timestamp when the window resets
- `X-RateLimit-Used`: Number of requests used in current window

## Authentication Endpoints

### POST /api/auth/register
User registration with email and password.

### NextAuth.js Endpoints
- `/api/auth/[...nextauth]` - NextAuth.js authentication handlers
- `/api/auth/logout` - User logout endpoint

## Health Check Endpoints

### GET /api/health
Basic application health check:
```json
{
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-15T10:30:00Z",
    "uptime": 3600,
    "environment": "development",
    "version": "1.0.0",
    "services": {
      "api": "operational",
      "auth": "operational"
    }
  }
}
```

### GET /api/health/db
Database connectivity health check:
```json
{
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-15T10:30:00Z",
    "database": {
      "status": "connected",
      "responseTime": 45,
      "tables": {
        "users": 10,
        "organizations": 3
      }
    }
  }
}
```

### GET /api/health/metrics (Protected)
Detailed system metrics for monitoring:
```json
{
  "data": {
    "timestamp": "2024-01-15T10:30:00Z",
    "system": {
      "uptime": 3600,
      "memory": { "rss": 123456, "heapTotal": 234567 },
      "cpu": { "user": 1000000, "system": 500000 }
    },
    "database": {
      "responseTime": 25,
      "entities": { "users": 10, "organizations": 3 }
    }
  }
}
```

## Request Logging

All API requests are automatically logged with:
- **Request ID**: Unique correlation ID for request tracing
- **User Context**: User ID and organization ID
- **Performance Metrics**: Response time tracking
- **Security Events**: Authentication and authorization failures
- **Rate Limiting**: Rate limit violations and warnings

### Log Format (Development)
```
[INFO] GET /api/example - 150ms - 200 - User: user123 - Org: org456
```

### Log Format (Production)
```json
{
  "level": "info",
  "message": "[INFO] GET /api/example - 150ms - 200 - User: user123 - Org: org456",
  "timestamp": "2024-01-15T10:30:00Z",
  "requestId": "req_1642248600000_abc123",
  "method": "GET",
  "path": "/api/example",
  "userId": "user123",
  "organizationId": "org456",
  "responseTime": 150,
  "statusCode": 200
}
```

## Error Tracking

### Error Categories
- **Authentication**: Login/session issues
- **Authorization**: Permission and access issues
- **Validation**: Input validation failures
- **Database**: Database connectivity and constraint errors
- **Rate Limit**: Rate limiting violations
- **External API**: Third-party service failures
- **Internal**: Application logic errors
- **Business Logic**: Domain-specific rule violations

### Error Severity Levels
- **Critical**: System-wide issues, data corruption
- **High**: Errors that break functionality
- **Medium**: Unexpected errors that don't break functionality
- **Low**: Minor issues, expected errors

### Error Entry Structure
```json
{
  "errorId": "err_1642248600000_xyz789",
  "requestId": "req_1642248600000_abc123",
  "timestamp": "2024-01-15T10:30:00Z",
  "category": "database",
  "severity": "high",
  "message": "Connection timeout",
  "userId": "user123",
  "organizationId": "org456",
  "path": "/api/example",
  "tags": ["middleware:withApiProtection", "user:user123"]
}
```

## API Standards
- **Request Format**: JSON
- **Response Format**: JSON with consistent structure
- **Error Handling**: Standardized error responses with correlation IDs
- **Status Codes**: RESTful HTTP status codes
- **Multi-tenancy**: Organization-scoped data access with Row-Level Security
- **Security**: All sensitive operations require authentication and organization membership

## Response Formats

### Success Response
```json
{
  "data": {},
  "message": "Optional success message"
}
```

### Paginated Response
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

### Error Response
```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": {} // Only in development
}
```

### Rate Limit Error Response
```json
{
  "error": "Too Many Requests",
  "code": "RATE_LIMIT_EXCEEDED"
}
```

## Example Implementation

See `/api/example` for a complete implementation demonstrating:
- Organization-scoped authentication
- Rate limiting with custom configuration
- Request logging and error tracking
- Proper response formatting
- TypeScript type safety

```typescript
// Basic protected endpoint
export const GET = withApiProtection(handleGet, {
  requireOrganization: true,
  rateLimit: rateLimitConfigs.api
})

// Custom rate limiting
export const POST = withApiProtection(handlePost, {
  requireOrganization: true,
  rateLimit: {
    windowMs: 60 * 1000,
    maxRequests: 10,
    keyGenerator: userKeyGenerator
  }
})

// No rate limiting
export const DELETE = withApiProtection(handleDelete, {
  requireOrganization: true,
  rateLimit: false
})
```

## Security Features

- **Row-Level Security**: Automatic organization-scoped data filtering
- **Request Logging**: Complete audit trail with correlation IDs
- **Rate Limiting**: Configurable per-endpoint, per-user, and per-organization
- **Error Tracking**: Comprehensive error analysis and categorization
- **Session Validation**: Secure JWT token validation on every request
- **Input Validation**: Zod schema validation with detailed error messages
- **CORS Protection**: Proper cross-origin resource sharing configuration