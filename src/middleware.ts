import NextAuth from "next-auth"
import { authConfig } from "@/lib/auth.config"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Create Edge Runtime compatible auth instance
const { auth } = NextAuth(authConfig)

const PROTECTED_ROUTES = [
  '/dashboard',
  '/admin',
  '/client-companies',
  '/deals',
  '/settings',
  '/organization',
  '/users',
  '/pipeline'
]

const AUTH_ROUTES = ['/login', '/register']

const PUBLIC_ROUTES = ['/', '/api/auth']

function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTES.some(route => pathname.startsWith(route))
}

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some(route => pathname.startsWith(route))
}

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some(route => pathname === route || pathname.startsWith(route))
}

function createRedirectUrl(req: NextRequest, destination: string, includeCallback = false): URL {
  const url = new URL(destination, req.url)

  if (includeCallback && req.nextUrl.pathname !== '/') {
    url.searchParams.set('callbackUrl', req.nextUrl.href)
  }

  return url
}

export default auth((req) => {
  const isLoggedIn = !!req.auth
  const { pathname } = req.nextUrl

  // Handle session validation for protected routes
  if (isProtectedRoute(pathname)) {
    if (!isLoggedIn) {
      // Redirect to login with return URL
      return NextResponse.redirect(
        createRedirectUrl(req, '/login', true)
      )
    }

    // Check for session validity (NextAuth v5 handles token refresh automatically)
    if (req.auth && typeof req.auth.expires === 'string') {
      const expiresAt = new Date(req.auth.expires)
      const now = new Date()

      if (expiresAt <= now) {
        // Session expired, redirect to login
        return NextResponse.redirect(
          createRedirectUrl(req, '/login', true)
        )
      }
    }

    // Allow access to protected routes
    return NextResponse.next()
  }

  // Handle authentication routes
  if (isAuthRoute(pathname)) {
    if (isLoggedIn) {
      // Get callback URL or default to dashboard
      const callbackUrl = req.nextUrl.searchParams.get('callbackUrl')
      const redirectUrl = callbackUrl && callbackUrl.startsWith('/')
        ? callbackUrl
        : '/dashboard'

      return NextResponse.redirect(new URL(redirectUrl, req.url))
    }

    // Allow access to auth routes when not logged in
    return NextResponse.next()
  }

  // Handle root path based on authentication status
  if (pathname === '/') {
    // Root path is public but could redirect logged-in users to dashboard
    // For now, we'll allow both authenticated and unauthenticated users
    return NextResponse.next()
  }

  // Handle public routes and API routes
  if (isPublicRoute(pathname)) {
    return NextResponse.next()
  }

  // For any other routes, allow access but this might need adjustment
  // based on future requirements
  return NextResponse.next()
})

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api/auth (NextAuth.js API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files with extensions (images, etc.)
     */
    '/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.).*)',
  ],
}