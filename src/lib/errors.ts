/**
 * Custom error classes for structured error handling
 */

export class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

export class DuplicateResourceError extends Error {
  constructor(message: string, public resource?: string) {
    super(message)
    this.name = 'DuplicateResourceError'
  }
}

export class NotFoundError extends Error {
  constructor(message: string, public resource?: string) {
    super(message)
    this.name = 'NotFoundError'
  }
}

export class PermissionError extends Error {
  constructor(message: string, public permission?: string) {
    super(message)
    this.name = 'PermissionError'
  }
}

export class InvitationError extends Error {
  constructor(message: string, public code?: 'EXPIRED' | 'ALREADY_USED' | 'INVALID_TOKEN') {
    super(message)
    this.name = 'InvitationError'
  }
}

/**
 * Maps error classes to HTTP status codes and response codes
 */
export function mapErrorToResponse(error: Error): { status: number; code?: string } {
  if (error instanceof ValidationError) {
    return { status: 400, code: 'VALIDATION_ERROR' }
  }

  if (error instanceof DuplicateResourceError) {
    return { status: 400, code: 'DUPLICATE_RESOURCE' }
  }

  if (error instanceof NotFoundError) {
    return { status: 404, code: 'NOT_FOUND' }
  }

  if (error instanceof PermissionError) {
    return { status: 403, code: 'PERMISSION_DENIED' }
  }

  if (error instanceof InvitationError) {
    return { status: 400, code: 'INVITATION_ERROR' }
  }

  // Handle Prisma errors
  if (error.message.includes('Unique constraint')) {
    return { status: 400, code: 'DUPLICATE_RESOURCE' }
  }

  if (error.message.includes('Record to update not found')) {
    return { status: 404, code: 'NOT_FOUND' }
  }

  if (error.message.includes('Record to delete does not exist')) {
    return { status: 404, code: 'NOT_FOUND' }
  }

  // Default to 500 for unknown errors
  return { status: 500, code: 'INTERNAL_ERROR' }
}