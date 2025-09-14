"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ArrowUpDown, Clock, Mail, MoreHorizontal, Trash2, UserCheck, UserX } from "lucide-react"
import { Role } from "@prisma/client"

export interface Invitation {
  id: string
  email: string
  role: Role
  status: 'pending' | 'expired' | 'used'
  expiresAt: string
  isUsed: boolean
  createdAt: string
  inviterName: string
}

interface ColumnActions {
  onResend: (invitation: Invitation) => void
  onRevoke: (invitation: Invitation) => void
  canManage: boolean
}

export function createColumns({ onResend, onRevoke, canManage }: ColumnActions): ColumnDef<Invitation>[] {
  const formatRole = (role: Role) => {
    switch (role) {
      case 'ADMIN':
        return 'Administrator'
      case 'MANAGER':
        return 'Manager'
      case 'SALES_REP':
        return 'Sales Representative'
      default:
        return role
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'pending':
        return 'default'
      case 'expired':
        return 'secondary'
      case 'used':
        return 'outline'
      default:
        return 'default'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-3 w-3 mr-1" />
      case 'expired':
        return <UserX className="h-3 w-3 mr-1" />
      case 'used':
        return <UserCheck className="h-3 w-3 mr-1" />
      default:
        return null
    }
  }

  return [
    {
      accessorKey: "email",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="hover:bg-transparent p-0"
        >
          Email
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <div className="font-medium">
          {row.getValue("email")}
        </div>
      ),
    },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ row }) => (
        <div className="capitalize">
          {formatRole(row.getValue("role"))}
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as string
        return (
          <Badge variant={getStatusVariant(status)} className="flex items-center w-fit">
            {getStatusIcon(status)}
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Badge>
        )
      },
    },
    {
      accessorKey: "inviterName",
      header: "Invited By",
      cell: ({ row }) => (
        <div>
          {row.getValue("inviterName")}
        </div>
      ),
    },
    {
      accessorKey: "createdAt",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="hover:bg-transparent p-0"
        >
          Created
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <div className="text-sm text-muted-foreground">
          {formatDate(row.getValue("createdAt"))}
        </div>
      ),
    },
    {
      accessorKey: "expiresAt",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="hover:bg-transparent p-0"
        >
          Expires
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const expiresAt = new Date(row.getValue("expiresAt"))
        const isExpired = expiresAt < new Date()

        return (
          <div className={`text-sm ${isExpired ? 'text-destructive' : 'text-muted-foreground'}`}>
            {formatDate(row.getValue("expiresAt"))}
          </div>
        )
      },
    },
    {
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const invitation = row.original
        const isPending = invitation.status === 'pending'
        const canResend = isPending && !invitation.isUsed
        const canRevoke = !invitation.isUsed

        if (!canManage) {
          return null
        }

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              {canResend && (
                <DropdownMenuItem
                  onClick={() => onResend(invitation)}
                  className="cursor-pointer"
                >
                  <Mail className="mr-2 h-4 w-4" />
                  Resend Invitation
                </DropdownMenuItem>
              )}
              {canRevoke && (
                <DropdownMenuItem
                  onClick={() => onRevoke(invitation)}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Revoke Invitation
                </DropdownMenuItem>
              )}
              {!canResend && !canRevoke && (
                <DropdownMenuItem disabled>
                  No actions available
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ]
}