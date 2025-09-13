import { DefaultSession } from "next-auth"
import { Role } from "@prisma/client"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      organizationId: string | null
      organizationName: string | null
      organizationDomain: string | null
      role: Role
      isActive: boolean
    } & DefaultSession["user"]
  }

  interface User {
    id: string
    email: string
    name?: string | null
    image?: string | null
    organizationId?: string | null
    role?: Role
    isActive?: boolean
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    organizationId: string | null
    organizationName: string | null
    organizationDomain: string | null
    role: Role
    isActive: boolean
  }
}