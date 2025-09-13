import { NextResponse } from 'next/server'
import { getCurrentOrganization } from '@/lib/organization-context'

export async function GET() {
  try {
    const organization = await getCurrentOrganization()

    if (!organization) {
      return NextResponse.json(
        { error: 'No organization found for current user' },
        { status: 404 }
      )
    }

    // Return organization data without any Prisma model references
    const organizationData = {
      id: organization.id,
      name: organization.name,
      domain: organization.domain,
      industry: organization.industry,
      size: organization.size,
      createdAt: organization.createdAt.toISOString(),
      updatedAt: organization.updatedAt.toISOString()
    }

    return NextResponse.json(organizationData)
  } catch (error) {
    console.error('[API] Failed to fetch current organization:', error)
    return NextResponse.json(
      { error: 'Failed to fetch organization data' },
      { status: 500 }
    )
  }
}