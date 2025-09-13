'use client'

import { SessionProvider } from 'next-auth/react'
import type { Session } from 'next-auth'
import React from 'react'

interface AuthContextProviderProps {
  children: React.ReactNode
  session?: Session | null
}

export function AuthContextProvider({
  children,
  session
}: AuthContextProviderProps) {
  return (
    <SessionProvider
      session={session}
      refetchInterval={5 * 60} // Refetch every 5 minutes
      refetchOnWindowFocus={true}
    >
      {children}
    </SessionProvider>
  )
}