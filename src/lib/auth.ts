import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/db"
import bcrypt from "bcryptjs"
import type { NextAuthConfig } from "next-auth"

export const authConfig: NextAuthConfig = {
  adapter: PrismaAdapter(prisma),
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const user = await prisma.user.findUnique({
          where: {
            email: credentials.email as string
          }
        })

        if (!user || !user.password) {
          return null
        }

        const passwordsMatch = await bcrypt.compare(
          credentials.password as string,
          user.password
        )

        if (!passwordsMatch) {
          return null
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image
        }
      }
    })
  ],
  session: {
    strategy: "jwt"
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.email = user.email

        // Fetch user's organization information
        // Note: We use direct Prisma call here to avoid middleware circular dependency
        try {
          const userWithOrg = await prisma.user.findUnique({
            where: { id: user.id },
            include: { organization: true }
          })

          if (userWithOrg) {
            token.organizationId = userWithOrg.organizationId
            token.organizationName = userWithOrg.organization?.name || null
            token.organizationDomain = userWithOrg.organization?.domain || null
          }
        } catch (error) {
          console.error('[Auth] Failed to fetch user organization:', error)
          // Don't fail auth if organization fetch fails
          token.organizationId = null
        }
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.email = token.email as string
        session.user.organizationId = token.organizationId as string | null
        session.user.organizationName = token.organizationName as string | null
        session.user.organizationDomain = token.organizationDomain as string | null
      }
      return session
    }
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  secret: process.env.AUTH_SECRET
}

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig)