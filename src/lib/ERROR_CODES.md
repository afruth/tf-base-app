# API Error Codes Reference

This document lists all standardized error codes, messages, and HTTP status codes used throughout the application.

## Error Class Structure

All errors follow this pattern:
- **Custom Error Class**: Structured error with specific type and code
- **HTTP Status Code**: Automatically mapped from error type
- **Message**: User-friendly, actionable error message
- **Error Code**: Machine-readable code for programmatic handling

## Validation Errors (400 Bad Request)

### ValidationError
**Status Code**: 400
**Error Code**: `VALIDATION_ERROR`

**Common Messages**:
- `"Validation failed: {field} is required"`
- `"Validation failed: {field} must be a valid email"`
- `"Validation failed: Password must be at least 8 characters"`
- `"Validation failed: Role must be one of: ADMIN, MANAGER, SALES_REP"`

**Usage**:
```typescript
throw new ValidationError('Validation failed: Email is required', 'email')
```

## Duplicate Resource Errors (400 Bad Request)

### DuplicateResourceError
**Status Code**: 400
**Error Code**: `DUPLICATE_RESOURCE`

**Common Messages**:
- `"User with this email already exists in your organization"`
- `"There is already a pending invitation for this email address"`
- `"An organization with this domain already exists"`
- `"A user with this email already exists"`

**Usage**:
```typescript
throw new DuplicateResourceError('User with this email already exists in your organization', 'user')
```

## Permission Errors (403 Forbidden)

### PermissionError
**Status Code**: 403
**Error Code**: `PERMISSION_DENIED`

**Common Messages**:
- `"Insufficient permissions"`
- `"Cannot assign role equal or higher than your own"`
- `"You don't have permission to manage this resource"`
- `"Organization membership required"`

**Usage**:
```typescript
throw new PermissionError('Insufficient permissions', 'CREATE_USERS')
```

## Not Found Errors (404 Not Found)

### NotFoundError
**Status Code**: 404
**Error Code**: `NOT_FOUND`

**Common Messages**:
- `"User not found"`
- `"Organization not found"`
- `"Invitation not found"`
- `"Resource not found"`

**Usage**:
```typescript
throw new NotFoundError('User not found', 'user')
```

## Invitation-Specific Errors (400 Bad Request)

### InvitationError
**Status Code**: 400
**Error Code**: `INVITATION_ERROR`

**Common Messages**:
- `"Invalid invitation token"`
- `"This invitation has already been used"`
- `"This invitation has expired"`
- `"Invitation not found or invalid"`

**Specific Codes**:
- `INVALID_TOKEN` - Token doesn't exist or is malformed
- `ALREADY_USED` - Invitation has been accepted already
- `EXPIRED` - Invitation has passed expiration date

**Usage**:
```typescript
throw new InvitationError('This invitation has expired', 'EXPIRED')
```

## Authentication Errors (401 Unauthorized)

**Status Code**: 401
**Error Code**: `AUTH_REQUIRED`

**Common Messages**:
- `"Unauthorized"`
- `"Authentication required"`
- `"Invalid session"`

## Database Errors

### Prisma Errors (Automatically Mapped)
- **Unique Constraint**: Maps to `DuplicateResourceError` (400)
- **Record Not Found**: Maps to `NotFoundError` (404)
- **Foreign Key Constraint**: Maps to validation error (400)

## Rate Limiting (429 Too Many Requests)

**Status Code**: 429
**Error Code**: `RATE_LIMIT_EXCEEDED`

**Common Messages**:
- `"Too Many Requests"`
- `"Rate limit exceeded. Please try again later"`

## Internal Server Errors (500 Internal Server Error)

**Status Code**: 500
**Error Code**: `INTERNAL_ERROR`

**Common Messages**:
- `"Internal server error"`
- `"An unexpected error occurred"`

## Usage Guidelines

### 1. Always Use Structured Errors
```typescript
// ❌ Don't do this
return createErrorResponse('Something went wrong', 400)

// ✅ Do this
throw new ValidationError('Email is required')
```

### 2. Provide Actionable Messages
```typescript
// ❌ Generic message
throw new ValidationError('Invalid data')

// ✅ Specific, actionable message
throw new ValidationError('Password must be at least 8 characters long')
```

### 3. Use handleApiError in Catch Blocks
```typescript
// ✅ Proper error handling
export async function POST(request: NextRequest) {
  try {
    // Your logic here
    if (!email) {
      throw new ValidationError('Email is required')
    }

    return createSuccessResponse(result, 200, 'Success')
  } catch (error) {
    return handleApiError(error as Error, 'Failed to process request')
  }
}
```

### 4. Error Response Format
All errors return this consistent format:
```json
{
  "error": "User-friendly error message",
  "code": "MACHINE_READABLE_CODE"
}
```

## Frontend Error Handling

The frontend should extract errors using:
```typescript
const response = await fetch('/api/endpoint')
if (!response.ok) {
  const error = await response.json()
  throw new Error(error.error || 'Request failed')
}
```

## Adding New Error Types

1. Add the error class to `/src/lib/errors.ts`
2. Update `mapErrorToResponse()` function
3. Add documentation to this file
4. Update relevant tests