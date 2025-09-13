import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { setOrganizationContext, clearOrganizationContext, withBypass } from './db-middleware'
import type { Organization, User } from '@prisma/client'

export type UserWithOrganization = User & {
  organization: Organization | null
}

/**
 * Get the current session with organization information
 * This function fetches organization data on-demand from the database
 * since the basic session (from Edge Runtime) only contains user ID
 */
export async function getSessionWithOrganization() {
  const session = await auth()

  if (!session?.user?.id) {
    return null
  }

  // Fetch user with organization from database
  // Use bypass mode to avoid RLS middleware circular dependency
  const userWithOrg = await withBypass(async () => {
    return await prisma.user.findUnique({
      where: { id: session.user.id },
      include: { organization: true }
    })
  })

  if (!userWithOrg) {
    return null
  }

  // Enhance the basic session with organization data
  return {
    ...session,
    user: {
      ...session.user,
      organizationId: userWithOrg.organizationId,
      organizationName: userWithOrg.organization?.name || null,
      organizationDomain: userWithOrg.organization?.domain || null,
      organization: userWithOrg.organization
    }
  }
}

/**
 * Set the organization context from the current session
 * This should be called at the beginning of API routes or server actions
 */
export async function setOrganizationFromSession(): Promise<string | null> {
  try {
    const session = await getSessionWithOrganization()

    if (!session?.user?.organizationId) {
      clearOrganizationContext()
      return null
    }

    setOrganizationContext(session.user.organizationId)
    return session.user.organizationId
  } catch (error) {
    console.error('[Organization Context] Failed to set organization from session:', error)
    clearOrganizationContext()
    return null
  }
}

/**
 * Get the current user's organization
 * Returns null if user is not authenticated or has no organization
 */
export async function getCurrentOrganization(): Promise<Organization | null> {
  const session = await getSessionWithOrganization()
  return session?.user?.organization || null
}

/**
 * Get the current user with their organization
 * Returns null if user is not authenticated
 */
export async function getCurrentUserWithOrganization(): Promise<UserWithOrganization | null> {
  const session = await getSessionWithOrganization()

  if (!session?.user?.id) {
    return null
  }

  return {
    id: session.user.id,
    email: session.user.email!,
    name: session.user.name || null,
    image: session.user.image || null,
    password: '', // Never expose password
    organizationId: session.user.organizationId || null,
    organization: session.user.organization || null,
    emailVerified: null, // Not used in our current implementation
    createdAt: new Date(), // These would come from the actual user record
    updatedAt: new Date()
  }
}

/**
 * Check if the current user has access to a specific organization
 */
export async function hasOrganizationAccess(organizationId: string): Promise<boolean> {
  const session = await getSessionWithOrganization()
  return session?.user?.organizationId === organizationId
}

/**
 * Validate that the current user belongs to the specified organization
 * Throws an error if not authorized
 */
export async function requireOrganizationAccess(organizationId: string): Promise<void> {
  const hasAccess = await hasOrganizationAccess(organizationId)

  if (!hasAccess) {
    const session = await getSessionWithOrganization()
    const userOrg = session?.user?.organizationId

    throw new Error(
      `Unauthorized: User belongs to organization ${userOrg || 'none'}, but tried to access ${organizationId}`
    )
  }
}

/**
 * Get organization by ID (system operation, bypasses RLS)
 */
export async function getOrganizationById(organizationId: string): Promise<Organization | null> {
  return withBypass(async () => {
    return await prisma.organization.findUnique({
      where: { id: organizationId }
    })
  })
}

/**
 * Create a new organization (system operation, bypasses RLS)
 */
export async function createOrganization(data: {
  name: string
  domain?: string
  industry?: string
  size?: string
}): Promise<Organization> {
  return withBypass(async () => {
    return await prisma.organization.create({
      data
    })
  })
}

/**
 * Assign a user to an organization (system operation, bypasses RLS)
 */
export async function assignUserToOrganization(
  userId: string,
  organizationId: string
): Promise<User> {
  return withBypass(async () => {
    return await prisma.user.update({
      where: { id: userId },
      data: { organizationId }
    })
  })
}

/**
 * Higher-order function to wrap API route handlers with organization context
 * Automatically sets organization context from session
 */
export function withOrganizationContext<T extends any[], R>(
  handler: (...args: T) => Promise<R>
) {
  return async (...args: T): Promise<R> => {
    try {
      await setOrganizationFromSession()
      return await handler(...args)
    } finally {
      clearOrganizationContext()
    }
  }
}

/**
 * Middleware helper for Next.js API routes
 * Sets organization context and provides it in the request
 */
export async function withOrganizationMiddleware<T>(
  req: any,
  handler: (req: any & { organizationId: string | null; organization: Organization | null }) => Promise<T>
): Promise<T> {
  try {
    const organizationId = await setOrganizationFromSession()
    const organization = organizationId ? await getCurrentOrganization() : null

    const enhancedReq = {
      ...req,
      organizationId,
      organization
    }

    return await handler(enhancedReq)
  } finally {
    clearOrganizationContext()
  }
}