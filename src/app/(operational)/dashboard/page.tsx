import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getRoleName } from "@/lib/permissions"

export default async function DashboardPage() {
  const session = await auth()

  if (!session) {
    redirect('/login')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back! Here&apos;s an overview of your sales performance.
        </p>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid auto-rows-min gap-4 md:grid-cols-3">
        <div className="bg-muted/50 aspect-video rounded-xl flex items-center justify-center">
          <div className="text-center space-y-2">
            <Skeleton className="h-8 w-20 mx-auto" />
            <p className="text-sm text-muted-foreground">Total Deals</p>
          </div>
        </div>
        <div className="bg-muted/50 aspect-video rounded-xl flex items-center justify-center">
          <div className="text-center space-y-2">
            <Skeleton className="h-8 w-24 mx-auto" />
            <p className="text-sm text-muted-foreground">Pipeline Value</p>
          </div>
        </div>
        <div className="bg-muted/50 aspect-video rounded-xl flex items-center justify-center">
          <div className="text-center space-y-2">
            <Skeleton className="h-8 w-16 mx-auto" />
            <p className="text-sm text-muted-foreground">Win Rate</p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-muted/50 min-h-[100vh] flex-1 rounded-xl md:min-h-min p-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 h-full">

          <Card>
            <CardHeader>
              <CardTitle>Welcome Back!</CardTitle>
              <CardDescription>
                You&apos;re logged in as {session.user?.email}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">
                  {session.user?.name ? `Name: ${session.user.name}` : 'No name set'}
                </p>
                <p className="text-sm text-muted-foreground">
                  Role: {getRoleName(session.user.role)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Status: {session.user.isActive ? 'Active' : 'Inactive'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Your latest deal activities</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
              <p className="text-xs text-muted-foreground">
                Activity tracking will be available in the next release
              </p>
            </CardContent>
          </Card>


          <Card>
            <CardHeader>
              <CardTitle>Pipeline Overview</CardTitle>
              <CardDescription>Your deals by stage</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Prospect</span>
                  <Skeleton className="h-4 w-8" />
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Qualified</span>
                  <Skeleton className="h-4 w-8" />
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Proposal</span>
                  <Skeleton className="h-4 w-8" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Pipeline stages will be available in the next release
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Upcoming Tasks</CardTitle>
              <CardDescription>Your next follow-ups</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-4/6" />
              </div>
              <p className="text-xs text-muted-foreground">
                Task management will be available in the next release
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}