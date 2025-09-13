import { prisma } from "./db"
import { withBypass } from "./db-middleware"
import bcrypt from "bcryptjs"
import type { User, Organization, Role } from "@prisma/client"

// Re-export cn function from cn.ts to avoid duplication
export { cn } from "./cn"

/**
 * Get user by email (system operation, bypasses RLS)
 */
export async function getUserByEmail(email: string): Promise<User | null> {
  return withBypass(async () => {
    return await prisma.user.findUnique({
      where: { email }
    })
  })
}

/**
 * Get user by email with organization (system operation, bypasses RLS)
 */
export async function getUserByEmailWithOrganization(email: string) {
  return withBypass(async () => {
    return await prisma.user.findUnique({
      where: { email },
      include: { organization: true }
    })
  })
}

/**
 * Create a new user (system operation, bypasses RLS)
 * If organizationId is provided, the user will be assigned to that organization
 * If role is not provided, defaults to SALES_REP
 */
export async function createUser(
  email: string,
  password: string,
  name?: string,
  organizationId?: string,
  role?: Role
): Promise<User> {
  const hashedPassword = await bcrypt.hash(password, 10)

  return withBypass(async () => {
    return await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name: name || null,
        organizationId: organizationId || null,
        role: role || 'SALES_REP', // Default role
        isActive: true, // Default active status
      }
    })
  })
}

/**
 * Create a user and organization together (system operation)
 * Useful for organization admin signup
 * The user creating an organization becomes an ADMIN by default
 */
export async function createUserWithOrganization(
  userData: {
    email: string
    password: string
    name?: string
    role?: Role
  },
  organizationData: {
    name: string
    domain?: string
    industry?: string
    size?: string
  }
): Promise<{ user: User; organization: Organization }> {
  return withBypass(async () => {
    return await prisma.$transaction(async (tx) => {
      // Create organization first
      const organization = await tx.organization.create({
        data: organizationData
      })

      // Create user with organization - defaults to ADMIN role for org creator
      const hashedPassword = await bcrypt.hash(userData.password, 10)
      const user = await tx.user.create({
        data: {
          email: userData.email,
          password: hashedPassword,
          name: userData.name || null,
          organizationId: organization.id,
          role: userData.role || 'ADMIN', // Organization creator gets admin role
          isActive: true, // Default active status
        }
      })

      return { user, organization }
    })
  })
}

/**
 * Update user's organization assignment (system operation, bypasses RLS)
 */
export async function updateUserOrganization(
  userId: string,
  organizationId: string | null
): Promise<User> {
  return withBypass(async () => {
    return await prisma.user.update({
      where: { id: userId },
      data: { organizationId }
    })
  })
}

/**
 * Get user by ID (system operation, bypasses RLS)
 */
export async function getUserById(userId: string): Promise<User | null> {
  return withBypass(async () => {
    return await prisma.user.findUnique({
      where: { id: userId }
    })
  })
}

/**
 * Get user by ID with organization (system operation, bypasses RLS)
 */
export async function getUserByIdWithOrganization(userId: string) {
  return withBypass(async () => {
    return await prisma.user.findUnique({
      where: { id: userId },
      include: { organization: true }
    })
  })
}

/**
 * Verify user password
 */
export async function verifyPassword(
  plainPassword: string,
  hashedPassword: string
): Promise<boolean> {
  return await bcrypt.compare(plainPassword, hashedPassword)
}

/**
 * Hash a password
 */
export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10)
}
