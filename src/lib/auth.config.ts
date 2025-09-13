import type { NextAuthConfig } from "next-auth"

/**
 * Edge Runtime compatible NextAuth configuration
 * This file contains ONLY the configuration that can run in Edge Runtime
 * NO Prisma imports or Node.js-specific code allowed here
 *
 * This is imported by middleware.ts which runs in Edge Runtime
 */
export const authConfig: NextAuthConfig = {
  session: {
    strategy: "jwt"
  },
  callbacks: {
    async jwt({ token, user }) {
      // Only store basic user info in JWT (Edge Runtime compatible)
      if (user) {
        token.id = user.id
        token.email = user.email
        token.organizationId = user.organizationId || null
        token.role = user.role!
        token.isActive = user.isActive!
        // DO NOT fetch organization data here - would require Prisma
        // Organization data will be fetched on-demand in Node.js runtime
      }
      return token
    },
    async session({ session, token }) {
      // Only pass through basic session data (Edge Runtime compatible)
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.email = token.email as string
        session.user.organizationId = token.organizationId as string | null
        session.user.role = token.role
        session.user.isActive = token.isActive
        // Organization details will be fetched by company-context when needed
        session.user.organizationName = null
        session.user.organizationDomain = null
      }
      return session
    }
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  // Providers will be added in auth.ts (Node.js runtime)
  providers: []
}