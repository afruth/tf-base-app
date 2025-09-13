import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/db"
import bcrypt from "bcryptjs"
import { authConfig } from "./auth.config"

/**
 * NextAuth configuration for Node.js runtime
 * This extends the Edge Runtime compatible config with full features
 *
 * Contains Prisma adapter, credentials provider, and other Node.js-specific code
 * This file should NOT be imported by middleware.ts (use auth.config.ts instead)
 */
const fullAuthConfig = {
  ...authConfig,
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

        // Use direct Prisma call to avoid middleware circular dependency
        const user = await prisma.user.findUnique({
          where: {
            email: credentials.email as string
          },
          include: {
            organization: true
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

        // Block inactive users from logging in
        if (!user.isActive) {
          return null
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          organizationId: user.organizationId,
          role: user.role,
          isActive: user.isActive
        }
      }
    })
  ],
  secret: process.env.AUTH_SECRET
}

export const { handlers, auth, signIn, signOut } = NextAuth(fullAuthConfig)