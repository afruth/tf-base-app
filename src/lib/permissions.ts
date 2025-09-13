import { Role, type User } from '@prisma/client'

/**
 * Permission types that can be checked in the application
 */
export enum Permission {
  // User management permissions
  MANAGE_USERS = 'MANAGE_USERS',
  VIEW_USERS = 'VIEW_USERS',
  CREATE_USERS = 'CREATE_USERS',
  UPDATE_USERS = 'UPDATE_USERS',
  DELETE_USERS = 'DELETE_USERS',
  MANAGE_USER_ROLES = 'MANAGE_USER_ROLES',

  // Organization management permissions
  MANAGE_ORGANIZATION = 'MANAGE_ORGANIZATION',
  VIEW_ORGANIZATION = 'VIEW_ORGANIZATION',

  // Deal management permissions
  MANAGE_ALL_DEALS = 'MANAGE_ALL_DEALS',
  VIEW_ALL_DEALS = 'VIEW_ALL_DEALS',
  MANAGE_OWN_DEALS = 'MANAGE_OWN_DEALS',
  VIEW_OWN_DEALS = 'VIEW_OWN_DEALS',

  // Pipeline management permissions
  MANAGE_PIPELINE = 'MANAGE_PIPELINE',
  VIEW_PIPELINE = 'VIEW_PIPELINE',

  // Client company management permissions
  MANAGE_ALL_CLIENTS = 'MANAGE_ALL_CLIENTS',
  VIEW_ALL_CLIENTS = 'VIEW_ALL_CLIENTS',
  MANAGE_OWN_CLIENTS = 'MANAGE_OWN_CLIENTS',
  VIEW_OWN_CLIENTS = 'VIEW_OWN_CLIENTS',

  // Reporting and analytics permissions
  VIEW_REPORTS = 'VIEW_REPORTS',
  VIEW_ALL_ANALYTICS = 'VIEW_ALL_ANALYTICS',
  VIEW_OWN_ANALYTICS = 'VIEW_OWN_ANALYTICS',
}

/**
 * Role hierarchy - higher roles inherit permissions from lower roles
 */
export const ROLE_HIERARCHY: Record<Role, number> = {
  [Role.SALES_REP]: 1,
  [Role.MANAGER]: 2,
  [Role.ADMIN]: 3,
}

// Base permissions for each role to avoid forward reference issues
const SALES_REP_PERMISSIONS = [
  Permission.MANAGE_OWN_DEALS,
  Permission.VIEW_OWN_DEALS,
  Permission.MANAGE_OWN_CLIENTS,
  Permission.VIEW_OWN_CLIENTS,
  Permission.VIEW_PIPELINE,
  Permission.VIEW_OWN_ANALYTICS,
]

const MANAGER_PERMISSIONS = [
  ...SALES_REP_PERMISSIONS,
  Permission.VIEW_ALL_DEALS,
  Permission.VIEW_ALL_CLIENTS,
  Permission.VIEW_USERS,
  Permission.VIEW_REPORTS,
  Permission.VIEW_ALL_ANALYTICS,
  Permission.MANAGE_PIPELINE,
]

const ADMIN_PERMISSIONS = [
  ...MANAGER_PERMISSIONS,
  Permission.MANAGE_USERS,
  Permission.CREATE_USERS,
  Permission.UPDATE_USERS,
  Permission.DELETE_USERS,
  Permission.MANAGE_USER_ROLES,
  Permission.MANAGE_ORGANIZATION,
  Permission.VIEW_ORGANIZATION,
  Permission.MANAGE_ALL_DEALS,
  Permission.MANAGE_ALL_CLIENTS,
]

/**
 * Permission mapping for each role
 */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [Role.SALES_REP]: SALES_REP_PERMISSIONS,
  [Role.MANAGER]: MANAGER_PERMISSIONS,
  [Role.ADMIN]: ADMIN_PERMISSIONS,
}

/**
 * Check if a user has a specific permission
 */
export function hasPermission(user: User, permission: Permission): boolean {
  if (!user.isActive) {
    return false
  }

  const userPermissions = ROLE_PERMISSIONS[user.role] || []
  return userPermissions.includes(permission)
}

/**
 * Check if a user has any of the specified permissions
 */
export function hasAnyPermission(user: User, permissions: Permission[]): boolean {
  return permissions.some(permission => hasPermission(user, permission))
}

/**
 * Check if a user has all of the specified permissions
 */
export function hasAllPermissions(user: User, permissions: Permission[]): boolean {
  return permissions.every(permission => hasPermission(user, permission))
}

/**
 * Check if a user's role is at least the specified minimum role
 */
export function hasMinimumRole(user: User, minimumRole: Role): boolean {
  if (!user.isActive) {
    return false
  }

  const userRoleLevel = ROLE_HIERARCHY[user.role] || 0
  const minimumRoleLevel = ROLE_HIERARCHY[minimumRole] || 0

  return userRoleLevel >= minimumRoleLevel
}

/**
 * Check if a user can access a resource owned by another user
 * - Users can always access their own resources
 * - Managers can access resources owned by sales reps in their organization
 * - Admins can access all resources in their organization
 */
export function canAccessUserResource(
  currentUser: User,
  resourceOwnerId: string
): boolean {
  if (!currentUser.isActive) {
    return false
  }

  // Users can always access their own resources
  if (currentUser.id === resourceOwnerId) {
    return true
  }

  // Managers and admins can access resources owned by others in their organization
  if (hasMinimumRole(currentUser, Role.MANAGER)) {
    return true
  }

  return false
}

/**
 * Get all permissions for a user's role
 */
export function getUserPermissions(user: User): Permission[] {
  if (!user.isActive) {
    return []
  }

  return ROLE_PERMISSIONS[user.role] || []
}

/**
 * Check if a role can perform an action on another role
 * Used for user management operations
 */
export function canManageRole(managerRole: Role, targetRole: Role): boolean {
  const managerLevel = ROLE_HIERARCHY[managerRole] || 0
  const targetLevel = ROLE_HIERARCHY[targetRole] || 0

  // Can only manage roles at the same level or lower
  // Admins can manage all roles, managers can manage sales reps, etc.
  return managerLevel > targetLevel
}

/**
 * Get available roles that a user can assign to others
 */
export function getAssignableRoles(user: User): Role[] {
  if (!user.isActive) {
    return []
  }

  const userLevel = ROLE_HIERARCHY[user.role] || 0

  return Object.entries(ROLE_HIERARCHY)
    .filter(([, level]) => level < userLevel)
    .map(([role]) => role as Role)
}

/**
 * Validate if a user can perform a specific action
 * Returns { allowed: boolean, reason?: string }
 */
export function validateUserAction(
  user: User,
  permission: Permission,
  resourceOwnerId?: string
): { allowed: boolean; reason?: string } {
  if (!user.isActive) {
    return { allowed: false, reason: 'User account is inactive' }
  }

  if (!hasPermission(user, permission)) {
    return { allowed: false, reason: 'Insufficient permissions' }
  }

  // If resource owner is specified, check access rights
  if (resourceOwnerId && !canAccessUserResource(user, resourceOwnerId)) {
    return { allowed: false, reason: 'Cannot access resource owned by another user' }
  }

  return { allowed: true }
}

/**
 * Type guard to check if a value is a valid Role
 */
export function isValidRole(value: unknown): value is Role {
  return typeof value === 'string' && Object.values(Role).includes(value as Role)
}

/**
 * Get a human-readable role name
 */
export function getRoleName(role: Role): string {
  const roleNames: Record<Role, string> = {
    [Role.ADMIN]: 'Administrator',
    [Role.MANAGER]: 'Manager',
    [Role.SALES_REP]: 'Sales Representative',
  }

  return roleNames[role] || 'Unknown Role'
}

/**
 * Get role color for UI display
 */
export function getRoleColor(role: Role): string {
  const roleColors: Record<Role, string> = {
    [Role.ADMIN]: 'bg-red-100 text-red-800',
    [Role.MANAGER]: 'bg-blue-100 text-blue-800',
    [Role.SALES_REP]: 'bg-green-100 text-green-800',
  }

  return roleColors[role] || 'bg-gray-100 text-gray-800'
}