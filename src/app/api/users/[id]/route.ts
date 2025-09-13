import { prisma } from '@/lib/db'
import {
  withOrganization,
  createErrorResponse,
  createSuccessResponse
} from '@/lib/api-helpers'
import { hasPermission, Permission, canManageRole, isValidRole } from '@/lib/permissions'
import { auth } from '@/lib/auth'
import type { RequestWithOrganization } from '@/lib/api-helpers'
import { Role } from '@prisma/client'
import { z } from 'zod'

// Validation schema for user updates
const updateUserSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  email: z.string().email('Invalid email format').optional(),
  role: z.nativeEnum(Role).optional(),
  isActive: z.boolean().optional(),
})

export const PATCH = withOrganization(async (
  req: RequestWithOrganization,
  { params }: { params: Promise<{ id: string }> }
) => {
  try {
    const session = await auth()
    if (!session?.user) {
      return createErrorResponse('Unauthorized', 401)
    }

    const resolvedParams = await params
    const userId = resolvedParams.id

    // Get the target user to check permissions and prevent self-actions
    const targetUser = await prisma.user.findFirst({
      where: {
        id: userId,
        organizationId: req.organizationId
      }
    })

    if (!targetUser) {
      return createErrorResponse('User not found', 404)
    }

    // Parse request body
    const body = await req.json()
    const validationResult = updateUserSchema.safeParse(body)

    if (!validationResult.success) {
      return createErrorResponse(
        'Validation failed',
        400,
        'VALIDATION_ERROR',
        validationResult.error.errors
      )
    }

    const updates = validationResult.data

    // Permission checks
    if (updates.role !== undefined || updates.isActive !== undefined) {
      // Role or status changes require MANAGE_USER_ROLES permission
      if (!hasPermission(session.user, Permission.MANAGE_USER_ROLES)) {
        return createErrorResponse('Insufficient permissions for role/status changes', 403)
      }

      // Check if current user can manage the target user's role
      if (updates.role && !canManageRole(session.user.role, targetUser.role)) {
        return createErrorResponse('Cannot modify user with equal or higher role', 403)
      }

      // Check if current user can assign the new role
      if (updates.role && !canManageRole(session.user.role, updates.role)) {
        return createErrorResponse('Cannot assign role equal or higher than your own', 403)
      }

      // Prevent self-deactivation or role change
      if (session.user.id === userId) {
        if (updates.isActive === false) {
          return createErrorResponse('Cannot deactivate your own account', 403)
        }
        if (updates.role && updates.role !== session.user.role) {
          return createErrorResponse('Cannot change your own role', 403)
        }
      }
    }

    // Basic user details changes require UPDATE_USERS permission
    if (updates.name !== undefined || updates.email !== undefined) {
      if (!hasPermission(session.user, Permission.UPDATE_USERS)) {
        return createErrorResponse('Insufficient permissions for user updates', 403)
      }
    }

    // Check if email is already taken (if email is being updated)
    if (updates.email && updates.email !== targetUser.email) {
      const existingUser = await prisma.user.findFirst({
        where: {
          email: updates.email,
          organizationId: req.organizationId,
          NOT: { id: userId }
        }
      })

      if (existingUser) {
        return createErrorResponse('Email address is already in use', 409)
      }
    }

    // Update the user
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updates,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        organizationId: true
      }
    })

    return createSuccessResponse(updatedUser, 200, 'User updated successfully')

  } catch (error) {
    console.error('Error updating user:', error)
    return createErrorResponse(
      'Failed to update user',
      500,
      'UPDATE_USER_ERROR'
    )
  }
})

export const DELETE = withOrganization(async (
  req: RequestWithOrganization,
  { params }: { params: Promise<{ id: string }> }
) => {
  try {
    const session = await auth()
    if (!session?.user) {
      return createErrorResponse('Unauthorized', 401)
    }

    const resolvedParams = await params
    const userId = resolvedParams.id

    // Check if user has permission to delete users
    if (!hasPermission(session.user, Permission.DELETE_USERS)) {
      return createErrorResponse('Insufficient permissions', 403)
    }

    // Prevent self-deletion
    if (session.user.id === userId) {
      return createErrorResponse('Cannot delete your own account', 403)
    }

    // Get the target user to check if it exists and verify organization
    const targetUser = await prisma.user.findFirst({
      where: {
        id: userId,
        organizationId: req.organizationId
      }
    })

    if (!targetUser) {
      return createErrorResponse('User not found', 404)
    }

    // Check if current user can manage the target user's role
    if (!canManageRole(session.user.role, targetUser.role)) {
      return createErrorResponse('Cannot delete user with equal or higher role', 403)
    }

    // Check if this would be the last admin
    if (targetUser.role === Role.ADMIN) {
      const adminCount = await prisma.user.count({
        where: {
          organizationId: req.organizationId,
          role: Role.ADMIN,
          isActive: true
        }
      })

      if (adminCount <= 1) {
        return createErrorResponse('Cannot delete the last active admin', 403)
      }
    }

    // Delete the user (this will cascade to related records based on schema)
    await prisma.user.delete({
      where: { id: userId }
    })

    return createSuccessResponse(
      { id: userId },
      200,
      'User deleted successfully'
    )

  } catch (error) {
    console.error('Error deleting user:', error)
    return createErrorResponse(
      'Failed to delete user',
      500,
      'DELETE_USER_ERROR'
    )
  }
})