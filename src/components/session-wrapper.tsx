'use client'

import { useSession } from 'next-auth/react'
import { SessionLoading } from '@/components/session-loading'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface SessionWrapperProps {
  children: React.ReactNode
  requireAuth?: boolean
  redirectTo?: string
}

export function SessionWrapper({
  children,
  requireAuth = true,
  redirectTo = '/login'
}: SessionWrapperProps) {
  const { status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === 'loading') return // Still loading

    if (requireAuth && status === 'unauthenticated') {
      router.push(redirectTo)
      return
    }
  }, [status, requireAuth, redirectTo, router])

  if (status === 'loading') {
    return <SessionLoading />
  }

  if (requireAuth && status === 'unauthenticated') {
    return <SessionLoading /> // Show loading while redirecting
  }

  return <>{children}</>
}