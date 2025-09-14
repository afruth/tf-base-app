import { Metadata } from 'next'
import { Suspense } from 'react'
import { AcceptInvitationForm } from '@/components/forms/accept-invitation-form'

export const metadata: Metadata = {
  title: 'Accept Invitation - TransfactorAI CRM',
  description: 'Accept your invitation to join an organization on TransfactorAI CRM',
}

export default function AcceptInvitationPage() {
  return (
    <div className="container flex h-screen w-screen flex-col items-center justify-center">
      <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[400px]">
        <div className="flex flex-col space-y-2 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">
            Accept Invitation
          </h1>
          <p className="text-sm text-muted-foreground">
            Set up your account to join your organization
          </p>
        </div>

        <Suspense fallback={<div className="text-center">Loading invitation...</div>}>
          <AcceptInvitationForm />
        </Suspense>
      </div>
    </div>
  )
}