import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Profile Settings',
  description: 'Manage your personal profile and preferences',
}

export default async function ProfilePage() {
  const session = await auth()

  if (!session) {
    redirect('/login')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Profile Settings</h1>
        <p className="text-muted-foreground">
          Manage your personal information and preferences.
        </p>
      </div>

      <div className="max-w-2xl space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>
              Update your personal details and contact information.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Name</label>
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Email</label>
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Phone</label>
              <Skeleton className="h-10 w-full" />
            </div>
            <Button disabled className="w-full">
              Save Changes
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              Profile editing will be available in the next release
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
            <CardDescription>
              Customize your application experience.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Time Zone</label>
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Language</label>
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Email Notifications</label>
              <div className="space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Preference settings will be available in the next release
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Security</CardTitle>
            <CardDescription>
              Manage your account security settings.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button variant="outline" disabled className="w-full">
              Change Password
            </Button>
            <Button variant="outline" disabled className="w-full">
              Enable Two-Factor Authentication
            </Button>
            <Button variant="outline" disabled className="w-full">
              Manage Sessions
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              Security features will be available in the next release
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}