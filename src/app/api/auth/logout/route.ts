import { NextRequest, NextResponse } from 'next/server'
import { signOut } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    // Sign out using NextAuth
    await signOut({ redirect: false })

    // Return success response
    return NextResponse.json(
      { message: 'Logged out successfully' },
      { status: 200 }
    )
  } catch (error) {
    console.error('Logout error:', error)

    return NextResponse.json(
      { error: 'Failed to logout' },
      { status: 500 }
    )
  }
}