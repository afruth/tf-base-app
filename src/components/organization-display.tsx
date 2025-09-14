'use client'

import { useOrganization } from '@/lib/organization-context'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useSession } from 'next-auth/react'
import { hasPermission, Permission } from '@/lib/permissions'
import Link from 'next/link'

export function OrganizationDisplay() {
  const { organization, isLoading, error, refetch } = useOrganization()
  const { data: session } = useSession()

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Organization</CardTitle>
          <CardDescription>Loading organization data...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse">
            <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-muted rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Organization</CardTitle>
          <CardDescription>Error loading organization data</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-destructive">{error}</p>
          <Button onClick={refetch} variant="outline" size="sm">
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!organization) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Organization</CardTitle>
          <CardDescription>No organization assigned</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            You are not currently assigned to an organization.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Organization</CardTitle>
        <CardDescription>Your organization details</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Name</span>
            <span className="text-sm font-medium">{organization.name}</span>
          </div>
          {organization.domain && (
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Domain</span>
              <span className="text-sm font-medium">{organization.domain}</span>
            </div>
          )}
          {organization.industry && (
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Industry</span>
              <span className="text-sm font-medium">{organization.industry}</span>
            </div>
          )}
          {organization.size && (
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Size</span>
              <span className="text-sm font-medium">{organization.size}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">ID</span>
            <span className="text-sm font-mono text-xs">{organization.id}</span>
          </div>
        </div>
        <div className="flex space-x-2 mt-4">
          <Button onClick={refetch} variant="outline" size="sm" className="flex-1">
            Refresh
          </Button>
          {session?.user && hasPermission(session.user, Permission.MANAGE_ORGANIZATION) && (
            <Link href="/settings/organization" className="flex-1">
              <Button variant="outline" size="sm" className="w-full">
                Settings
              </Button>
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  )
}