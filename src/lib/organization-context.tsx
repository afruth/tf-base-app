'use client'

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import type { CompanyContextType, Organization, OrganizationApiResponse, OrganizationApiError } from '@/types/organization'

const OrganizationContext = createContext<CompanyContextType | undefined>(undefined)

interface OrganizationProviderProps {
  children: React.ReactNode
}

// Cache for organization data to persist across navigation
const organizationCache = new Map<string, {
  organization: Organization;
  timestamp: number;
  ttl: number;
}>()

const CACHE_TTL = 5 * 60 * 1000 // 5 minutes cache

function getCachedOrganization(organizationId: string): Organization | null {
  const cached = organizationCache.get(organizationId)
  if (!cached) {
    console.log('[OrganizationCache] No cached data for organizationId:', organizationId)
    return null
  }

  const now = Date.now()
  if (now > cached.timestamp + cached.ttl) {
    console.log('[OrganizationCache] Cached data expired for organizationId:', organizationId)
    organizationCache.delete(organizationId)
    return null
  }

  console.log('[OrganizationCache] Found cached data for organizationId:', organizationId)
  return cached.organization
}

function setCachedOrganization(organizationId: string, organization: Organization) {
  console.log('[OrganizationCache] Caching data for organizationId:', organizationId, 'organization:', organization.name)
  organizationCache.set(organizationId, {
    organization,
    timestamp: Date.now(),
    ttl: CACHE_TTL
  })
}

export function OrganizationProvider({ children }: OrganizationProviderProps) {
  const { data: session, status } = useSession()
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchOrganization = useCallback(async (organizationId: string, forceRefresh = false) => {
    if (!organizationId) {
      setOrganization(null)
      setIsLoading(false)
      setError(null)
      return
    }

    // Check cache first if not forcing refresh
    if (!forceRefresh) {
      const cached = getCachedOrganization(organizationId)
      if (cached) {
        setOrganization(cached)
        setIsLoading(false)
        setError(null)
        return
      }
    }

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/organization/current')

      if (!response.ok) {
        if (response.status === 404) {
          setOrganization(null)
          setError('No organization found for current user')
        } else {
          const errorData: OrganizationApiError = await response.json()
          throw new Error(errorData.error || 'Failed to fetch organization')
        }
        return
      }

      const data: OrganizationApiResponse = await response.json()

      // Convert API response to Organization type
      const org: Organization = {
        id: data.id,
        name: data.name,
        domain: data.domain,
        industry: data.industry,
        size: data.size,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt
      }

      // Cache the organization data
      setCachedOrganization(organizationId, org)
      setOrganization(org)
    } catch (err) {
      console.error('[OrganizationContext] Failed to fetch organization:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch organization')
      setOrganization(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Load organization when session becomes available
  useEffect(() => {
    if (status === 'loading') {
      setIsLoading(true)
      return
    }

    if (status === 'unauthenticated') {
      setOrganization(null)
      setIsLoading(false)
      setError(null)
      return
    }

    if (status === 'authenticated') {
      const organizationId = session?.user?.organizationId
      if (organizationId) {
        // First check cache synchronously - this will load instantly if data exists
        const cached = getCachedOrganization(organizationId)
        if (cached) {
          setOrganization(cached)
          setIsLoading(false)
          setError(null)
        } else {
          // Only fetch if we don't have cached data
          fetchOrganization(organizationId)
        }
      } else {
        setOrganization(null)
        setIsLoading(false)
        setError(null)
      }
    }
  }, [status, session?.user?.organizationId, fetchOrganization])

  const refetch = useCallback(async () => {
    const organizationId = session?.user?.organizationId
    if (organizationId) {
      await fetchOrganization(organizationId, true) // Force refresh bypasses cache
    }
  }, [session?.user?.organizationId, fetchOrganization])

  const value: CompanyContextType = {
    organization,
    isLoading,
    error,
    refetch
  }

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  )
}

/**
 * Hook to access organization data in React components
 * @returns {CompanyContextType} Organization context with organization data, loading state, error, and refetch function
 * @throws {Error} If used outside of OrganizationProvider
 */
export function useOrganization(): CompanyContextType {
  const context = useContext(OrganizationContext)

  if (context === undefined) {
    throw new Error('useOrganization must be used within a OrganizationProvider')
  }

  return context
}


/**
 * Hook to get the current organization or null
 * @returns {Organization | null} Current organization or null if not available
 */
export function useOrganizationData(): Organization | null {
  const { organization } = useOrganization()
  return organization
}

/**
 * Hook to check if the user has an organization
 * @returns {boolean} True if user has an organization, false otherwise
 */
export function useHasOrganization(): boolean {
  const { organization, isLoading } = useOrganization()
  return !isLoading && organization !== null
}