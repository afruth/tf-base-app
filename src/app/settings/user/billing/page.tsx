import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Billing & Subscription',
  description: 'Manage your subscription and billing information',
}

export default async function BillingPage() {
  const session = await auth()

  if (!session) {
    redirect('/login')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Billing & Subscription</h1>
        <p className="text-muted-foreground">
          Manage your subscription plan and billing information.
        </p>
      </div>

      <div className="max-w-4xl space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Current Plan
              <Badge variant="secondary">Free Trial</Badge>
            </CardTitle>
            <CardDescription>
              You&apos;re currently on a free trial plan.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-sm font-medium">Features Included</p>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Up to 5 users</li>
                  <li>• Basic CRM features</li>
                  <li>• Email support</li>
                  <li>• 30-day trial</li>
                </ul>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Usage</p>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Users:</span>
                    <span>1 / 5</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Storage:</span>
                    <span>2.1 GB / 10 GB</span>
                  </div>
                  <div className="flex justify-between">
                    <span>API Calls:</span>
                    <span>847 / 1000</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button disabled>
                Upgrade Plan
              </Button>
              <Button variant="outline" disabled>
                View All Plans
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Method</CardTitle>
            <CardDescription>
              Manage your payment information and billing address.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 border border-dashed rounded-lg">
              <div className="text-center space-y-2">
                <p className="text-sm text-muted-foreground">No payment method added</p>
                <Button disabled size="sm">
                  Add Payment Method
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground text-center">
              Payment processing will be available in the next release
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Billing History</CardTitle>
            <CardDescription>
              View your past invoices and payment history.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between py-2 border-b">
                <div>
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24 mt-1" />
                </div>
                <div className="text-right">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-3 w-12 mt-1 ml-auto" />
                </div>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <div>
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-20 mt-1" />
                </div>
                <div className="text-right">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-3 w-12 mt-1 ml-auto" />
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground text-center">
              Billing history will be available in the next release
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}