# API Routes Directory Rules

## Route Handler Structure
- Use named exports: `GET`, `POST`, `PUT`, `DELETE`, `PATCH`
- Return `Response` objects or use `NextResponse`
- Handle all HTTP methods your endpoint supports
- Implement proper error handling and status codes

## File Organization
- `route.ts`: Main API route handlers
- `[...nextauth]/route.ts`: NextAuth.js authentication routes
- Group related endpoints in subdirectories
- Use dynamic routes `[id]/route.ts` for resource-specific operations

## Authentication Integration
- Use NextAuth.js for authentication
- Implement session validation in protected routes
- Use middleware for route-level protection
- Handle authentication errors gracefully

## Request/Response Patterns
```tsx
import { NextRequest } from 'next/server'
import { createSuccessResponse, handleApiError } from '@/lib/api-helpers'
import { auth } from '@/lib/auth'
import { ValidationError, PermissionError } from '@/lib/errors'

export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session) {
      throw new PermissionError('Authentication required')
    }

    // Handler logic with validation
    if (!someRequiredField) {
      throw new ValidationError('Required field is missing')
    }

    return createSuccessResponse(result, 200, 'Success message')
  } catch (error) {
    return handleApiError(error as Error, 'Fallback error message')
  }
}
```

## Error Handling Standards (MANDATORY)
**📖 Reference**: See `/src/lib/ERROR_CODES.md` for complete error codes and messages

### ✅ REQUIRED: Use Structured Errors
- **NEVER** use `createErrorResponse()` directly in route handlers
- **ALWAYS** throw structured error classes and use `handleApiError()`
- **ALWAYS** import error classes from `@/lib/errors`

### ✅ REQUIRED: Structured Error Classes
```tsx
// Import structured errors
import {
  ValidationError,
  DuplicateResourceError,
  NotFoundError,
  PermissionError,
  InvitationError
} from '@/lib/errors'

// Use structured errors instead of generic responses
throw new ValidationError('Email is required')           // 400
throw new DuplicateResourceError('User already exists')  // 400
throw new NotFoundError('User not found')               // 404
throw new PermissionError('Insufficient permissions')    // 403
throw new InvitationError('Token expired', 'EXPIRED')   // 400
```

### ✅ REQUIRED: Error Handling Pattern
```tsx
export async function POST(request: NextRequest) {
  try {
    // 1. Validate input
    const validationResult = schema.safeParse(body)
    if (!validationResult.success) {
      throw new ValidationError(`Validation failed: ${errors.join(', ')}`)
    }

    // 2. Check permissions
    if (!hasPermission(user, 'REQUIRED_PERMISSION')) {
      throw new PermissionError('Insufficient permissions')
    }

    // 3. Check for duplicates
    const existing = await findExisting(data)
    if (existing) {
      throw new DuplicateResourceError('Resource already exists')
    }

    // 4. Business logic
    const result = await performOperation(data)

    return createSuccessResponse(result, 201, 'Created successfully')
  } catch (error) {
    // 5. ALWAYS use handleApiError for consistent error responses
    return handleApiError(error as Error, 'Operation failed')
  }
}
```

### ❌ FORBIDDEN: Direct Error Responses
```tsx
// ❌ DON'T DO THIS - Direct error responses
return createErrorResponse('Something went wrong', 400)
return NextResponse.json({ error: 'Bad request' }, { status: 400 })

// ✅ DO THIS - Structured errors
throw new ValidationError('Email is required')
```

### Error Response Consistency
All errors automatically return this format:
```json
{
  "error": "User-friendly error message",
  "code": "MACHINE_READABLE_CODE"
}
```

## Database Operations
- Use Prisma client from `@/lib/db`
- Implement proper transaction handling
- Handle database connection errors
- Use appropriate indexes for query performance

## Validation & Security
- Validate all input data using Zod or similar
- Sanitize user input
- Rate limit API endpoints
- Use CORS appropriately
- Never expose sensitive information in responses

## Response Format Standards
```tsx
// Success Response
{
  data: any,
  message?: string
}

// Error Response
{
  error: string,
  details?: any // Only in development
}

// Paginated Response
{
  data: any[],
  pagination: {
    page: number,
    limit: number,
    total: number,
    totalPages: number
  }
}
```

## Performance Considerations
- Implement pagination for list endpoints
- Use database-level filtering and sorting
- Cache responses when appropriate
- Optimize database queries
- Use streaming for large responses

## NextAuth.js Specific Rules
- Keep authentication configuration in `/lib/auth.ts`
- Use proper providers and adapters
- Implement custom pages for auth flows
- Handle JWT and session management correctly