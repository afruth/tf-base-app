import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from '@/lib/db'
import { hasPermission, Permission } from '@/lib/permissions'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { OrganizationForm } from '@/components/forms/organization-form'
import { Separator } from '@/components/ui/separator'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Organization Settings',
  description: 'Manage your organization information and settings',
}

export default async function OrganizationSettingsPage() {
  const session = await auth()

  if (!session) {
    redirect('/login')
  }

  // Check if user has permission to manage organization
  if (!hasPermission(session.user, Permission.MANAGE_ORGANIZATION)) {
    // If user doesn't have permission, show read-only view
    if (!session.user.organizationId) {
      redirect('/dashboard')
    }

    // Fetch organization for read-only display
    const organization = await prisma.organization.findUnique({
      where: {
        id: session.user.organizationId
      }
    })

    if (!organization) {
      redirect('/dashboard')
    }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Organization</h1>
          <p className="text-muted-foreground">
            View your organization details. Only administrators can edit these settings.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Organization Information</CardTitle>
            <CardDescription>
              View your organization details. Only administrators can edit these settings.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm font-medium text-muted-foreground">Name</span>
                <span className="text-sm">{organization.name}</span>
              </div>
              {organization.domain && (
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-muted-foreground">Domain</span>
                  <span className="text-sm">{organization.domain}</span>
                </div>
              )}
              {organization.industry && (
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-muted-foreground">Industry</span>
                  <span className="text-sm">{organization.industry}</span>
                </div>
              )}
              {organization.size && (
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-muted-foreground">Size</span>
                  <span className="text-sm">{organization.size}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between">
                <span className="text-sm font-medium text-muted-foreground">Created</span>
                <span className="text-sm">{organization.createdAt.toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium text-muted-foreground">Last Updated</span>
                <span className="text-sm">{organization.updatedAt.toLocaleDateString()}</span>
              </div>
            </div>

            <div className="rounded-md border p-3 bg-muted/30">
              <p className="text-xs text-muted-foreground">
                <strong>Note:</strong> You need administrator privileges to edit organization settings.
                Contact your organization administrator if you need to make changes.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // User has permission to manage organization
  if (!session.user.organizationId) {
    redirect('/dashboard')
  }

  // Fetch organization for editing
  const organization = await prisma.organization.findUnique({
    where: {
      id: session.user.organizationId
    }
  })

  if (!organization) {
    redirect('/dashboard')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Organization Settings</h1>
        <p className="text-muted-foreground">
          Manage your organization information and settings.
        </p>
      </div>

      <div className="max-w-2xl">
        <OrganizationForm
          organization={organization}
        />
      </div>
    </div>
  )
}