import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { hasPermission, Permission } from "@/lib/permissions"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { InvitationsTable } from "./components/invitations-table"

export default async function InvitationsPage() {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  // Check if user has permission to manage users (includes invitations)
  if (!hasPermission(session.user, Permission.VIEW_USERS)) {
    redirect('/dashboard')
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Invitation Management</h1>
          <p className="text-muted-foreground">
            Manage pending and sent invitations
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Invitations</CardTitle>
            <CardDescription>
              View and manage all pending user invitations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InvitationsTable canCreateUsers={hasPermission(session.user, Permission.CREATE_USERS)} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}