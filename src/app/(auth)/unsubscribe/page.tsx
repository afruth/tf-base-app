import { Suspense } from 'react'
import { prisma } from '@/lib/db'
import { setUserEmailPreferences } from '@/lib/email'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface UnsubscribePageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

async function UnsubscribeContent({ searchParams }: { searchParams: { [key: string]: string | string[] | undefined } }) {
  const userId = typeof searchParams.user === 'string' ? searchParams.user : null
  const token = typeof searchParams.token === 'string' ? searchParams.token : null

  if (!userId || !token) {
    return (
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <CardTitle>Invalid Link</CardTitle>
          <CardDescription>
            This unsubscribe link is invalid or malformed.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  try {
    // Verify the unsubscribe token
    const user = await prisma.user.findFirst({
      where: {
        id: userId,
        unsubscribeToken: token
      },
      select: {
        id: true,
        email: true,
        emailPreferences: true
      }
    })

    if (!user) {
      return (
        <Card className="mx-auto max-w-md">
          <CardHeader>
            <CardTitle>Invalid Link</CardTitle>
            <CardDescription>
              This unsubscribe link has expired or is invalid.
            </CardDescription>
          </CardHeader>
        </Card>
      )
    }

    // Update email preferences to disable marketing emails
    const currentPreferences = user.emailPreferences as any || { marketing: true, notifications: true, updates: true }
    const newPreferences = {
      ...currentPreferences,
      marketing: false
    }

    const success = await setUserEmailPreferences(user.id, newPreferences)

    if (!success) {
      return (
        <Card className="mx-auto max-w-md">
          <CardHeader>
            <CardTitle>Error</CardTitle>
            <CardDescription>
              There was an error processing your unsubscribe request. Please try again later.
            </CardDescription>
          </CardHeader>
        </Card>
      )
    }

    return (
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <CardTitle>Successfully Unsubscribed</CardTitle>
          <CardDescription>
            You have been unsubscribed from marketing emails.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            You will no longer receive marketing emails from TransfactorAI CRM.
            You will still receive important transactional emails related to your account.
          </p>
          <p className="text-sm text-muted-foreground mt-4">
            If you change your mind, you can update your email preferences in your account settings.
          </p>
        </CardContent>
      </Card>
    )
  } catch (error) {
    console.error('Error processing unsubscribe:', error)
    return (
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <CardTitle>Error</CardTitle>
          <CardDescription>
            There was an error processing your request. Please try again later.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }
}

export default async function UnsubscribePage({ searchParams }: UnsubscribePageProps) {
  const params = await searchParams

  return (
    <main className="container mx-auto p-4 min-h-screen flex items-center justify-center">
      <Suspense fallback={<div>Processing...</div>}>
        <UnsubscribeContent searchParams={params} />
      </Suspense>
    </main>
  )
}

export const metadata = {
  title: 'Unsubscribe - TransfactorAI CRM',
  description: 'Unsubscribe from marketing emails'
}