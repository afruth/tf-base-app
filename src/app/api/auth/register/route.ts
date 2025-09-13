import { NextResponse } from 'next/server'
import { createUser, createUserWithOrganization, getUserByEmail } from '@/lib/server-utils'
import { registerApiSchema } from '@/lib/validations'

export async function POST(request: Request) {
  try {
    const body = await request.json()

    // Validate the request body using the API schema
    const validation = registerApiSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: validation.error.issues.map(issue => ({
            field: issue.path.join('.'),
            message: issue.message
          }))
        },
        { status: 400 }
      )
    }

    const { email, password, name, organization } = validation.data

    // Check if user already exists
    const existingUser = await getUserByEmail(email)
    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 409 }
      )
    }

    // Always create user with organization
    const result = await createUserWithOrganization(
      {
        email,
        password,
        name,
        role: 'ADMIN' // Organization creator becomes admin
      },
      {
        name: organization.name,
        domain: organization.domain,
        industry: organization.industry,
        size: organization.size
      }
    )

    const responseData = {
      message: 'User and organization created successfully. You are now an admin of your organization.',
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
        role: result.user.role
      },
      organization: {
        id: result.organization.id,
        name: result.organization.name,
        domain: result.organization.domain
      }
    }

    return NextResponse.json(responseData, { status: 201 })

  } catch (error) {
    console.error('Registration error:', error)

    // Handle specific database errors
    if (error instanceof Error) {
      // Check for unique constraint violation (domain already exists)
      if (error.message.includes('Unique constraint failed on the constraint: `Organization_domain_key`')) {
        return NextResponse.json(
          { error: 'An organization with this domain already exists' },
          { status: 409 }
        )
      }
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}