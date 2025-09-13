'use client'

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import type { CompanyContextType, Organization, OrganizationApiResponse, OrganizationApiError } from '@/types/organization'

const CompanyContext = createContext<CompanyContextType | undefined>(undefined)

interface CompanyProviderProps {
  children: React.ReactNode
}

export function CompanyProvider({ children }: CompanyProviderProps) {
  const { data: session, status } = useSession()
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchOrganization = useCallback(async () => {
    if (!session?.user?.organizationId) {
      setOrganization(null)
      setIsLoading(false)
      setError(null)
      return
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

      setOrganization(org)
    } catch (err) {
      console.error('[CompanyContext] Failed to fetch organization:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch organization')
      setOrganization(null)
    } finally {
      setIsLoading(false)
    }
  }, [session?.user?.organizationId])

  // Fetch organization when session changes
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
      fetchOrganization()
    }
  }, [status, fetchOrganization])

  const refetch = useCallback(async () => {
    await fetchOrganization()
  }, [fetchOrganization])

  const value: CompanyContextType = {
    organization,
    isLoading,
    error,
    refetch
  }

  return (
    <CompanyContext.Provider value={value}>
      {children}
    </CompanyContext.Provider>
  )
}

/**
 * Hook to access company/organization data in React components
 * @returns {CompanyContextType} Company context with organization data, loading state, error, and refetch function
 * @throws {Error} If used outside of CompanyProvider
 */
export function useCompany(): CompanyContextType {
  const context = useContext(CompanyContext)

  if (context === undefined) {
    throw new Error('useCompany must be used within a CompanyProvider')
  }

  return context
}

/**
 * Hook to get the current organization or null
 * @returns {Organization | null} Current organization or null if not available
 */
export function useOrganization(): Organization | null {
  const { organization } = useCompany()
  return organization
}

/**
 * Hook to check if the user has an organization
 * @returns {boolean} True if user has an organization, false otherwise
 */
export function useHasOrganization(): boolean {
  const { organization, isLoading } = useCompany()
  return !isLoading && organization !== null
}