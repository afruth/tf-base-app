import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { hasPermission, Permission } from "@/lib/permissions"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { UsersTable } from "./components/users-table"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"

export default async function UsersPage() {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  // Check if user has permission to manage users
  if (!hasPermission(session.user, Permission.VIEW_USERS)) {
    redirect('/dashboard')
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground">
            Manage all users in your organization
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Users</CardTitle>
            <CardDescription>
              View and manage all users in your organization
            </CardDescription>
          </CardHeader>
          <CardContent>
            <UsersTable canCreateUsers={hasPermission(session.user, Permission.CREATE_USERS)} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}