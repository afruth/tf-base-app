"use client"

import * as React from "react"
import {
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  VisibilityState,
} from "@tanstack/react-table"
import { ChevronDown, Search, X, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { createColumns, type User } from "./columns"
import { UserEditDialog } from "./user-edit-dialog"
import { ConfirmationDialog } from "./confirmation-dialog"
import { toast } from "sonner"
import { useSession } from "next-auth/react"
import { hasPermission, Permission, getAssignableRoles } from "@/lib/permissions"
import { Role } from "@prisma/client"

interface UsersResponse {
  data: User[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

interface UsersTableProps {
  canCreateUsers?: boolean
}

export function UsersTable({ canCreateUsers = false }: UsersTableProps) {
  const [data, setData] = React.useState<User[]>([])
  const [loading, setLoading] = React.useState(true)
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = React.useState({})
  const [pagination, setPagination] = React.useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  })

  // Filters
  const [search, setSearch] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState("all")
  const [statusFilter, setStatusFilter] = React.useState("all")

  // Dialog states
  const [editDialogOpen, setEditDialogOpen] = React.useState(false)
  const [confirmDialogOpen, setConfirmDialogOpen] = React.useState(false)
  const [selectedUser, setSelectedUser] = React.useState<User | null>(null)
  const [confirmAction, setConfirmAction] = React.useState<"delete" | "deactivate" | "activate">("delete")
  const [dialogMode, setDialogMode] = React.useState<"create" | "edit">("edit")

  // Get session for permissions
  const { data: session } = useSession()
  const currentUser = session?.user

  // Get available roles for the current user
  const availableRoles = React.useMemo(() => {
    if (!currentUser) return []
    return getAssignableRoles(currentUser)
  }, [currentUser])

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = React.useState("")

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
    }, 300)

    return () => clearTimeout(timer)
  }, [search])

  const fetchUsers = React.useCallback(async () => {
    setLoading(true)
    try {
      const searchParams = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        ...(debouncedSearch && { search: debouncedSearch }),
        ...(roleFilter !== 'all' && { role: roleFilter }),
        ...(statusFilter !== 'all' && { status: statusFilter }),
      })

      const response = await fetch(`/api/users?${searchParams}`)
      if (!response.ok) {
        throw new Error('Failed to fetch users')
      }

      const result: UsersResponse = await response.json()
      setData(result.data)
      setPagination(prev => ({
        ...prev,
        total: result.pagination.total,
        totalPages: result.pagination.totalPages
      }))
    } catch (error) {
      console.error('Error fetching users:', error)
      setData([])
    } finally {
      setLoading(false)
    }
  }, [pagination.page, pagination.limit, debouncedSearch, roleFilter, statusFilter])

  React.useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  // Action handlers
  const handleCreateUser = React.useCallback(() => {
    setSelectedUser(null)
    setDialogMode("create")
    setEditDialogOpen(true)
  }, [])

  const handleEditUser = React.useCallback((user: User) => {
    setSelectedUser(user)
    setDialogMode("edit")
    setEditDialogOpen(true)
  }, [])

  const handleDeleteUser = React.useCallback((user: User) => {
    setSelectedUser(user)
    setConfirmAction("delete")
    setConfirmDialogOpen(true)
  }, [])

  const handleToggleStatus = React.useCallback((user: User) => {
    setSelectedUser(user)
    setConfirmAction(user.isActive ? "deactivate" : "activate")
    setConfirmDialogOpen(true)
  }, [])

  const handleUserUpdated = React.useCallback((userData: User | { user: User, temporaryPassword?: string }) => {
    // Handle both direct user object and response with temporaryPassword
    const user = 'user' in userData ? userData.user : userData

    if (dialogMode === "create") {
      // Add new user to the beginning of the list
      setData(prev => [user, ...prev])

      // Show temporary password if provided
      if ('temporaryPassword' in userData && userData.temporaryPassword) {
        toast.success(`User created successfully! Temporary password: ${userData.temporaryPassword}`)
      } else {
        toast.success("User created successfully!")
      }
    } else {
      // Update existing user
      setData(prev => prev.map(u => u.id === user.id ? user : u))
      toast.success("User updated successfully!")
    }
  }, [dialogMode])

  const handleConfirmAction = React.useCallback(async (user: User) => {
    try {
      if (confirmAction === "delete") {
        const response = await fetch(`/api/users/${user.id}`, {
          method: "DELETE",
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || "Failed to delete user")
        }

        // Remove user from local data
        setData(prev => prev.filter(u => u.id !== user.id))
        toast.success("User deleted successfully")
      } else {
        // Handle activate/deactivate
        const newStatus = confirmAction === "activate"
        const response = await fetch(`/api/users/${user.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ isActive: newStatus }),
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || `Failed to ${confirmAction} user`)
        }

        // Update user in local data
        setData(prev => prev.map(u => u.id === user.id ? result.data : u))
        toast.success(`User ${confirmAction}d successfully`)
      }
    } catch (error) {
      console.error(`Error ${confirmAction}ing user:`, error)
      toast.error(error instanceof Error ? error.message : `Failed to ${confirmAction} user`)
      throw error // Re-throw to prevent dialog from closing
    }
  }, [confirmAction])

  // Create columns with action handlers
  const columns = React.useMemo(() => createColumns({
    onEditUser: handleEditUser,
    onDeleteUser: handleDeleteUser,
    onToggleStatus: handleToggleStatus,
  }), [handleEditUser, handleDeleteUser, handleToggleStatus])

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
    manualPagination: true, // We handle pagination server-side
    pageCount: pagination.totalPages,
  })

  const clearFilters = () => {
    setSearch("")
    setRoleFilter("all")
    setStatusFilter("all")
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const hasActiveFilters = search || roleFilter !== 'all' || statusFilter !== 'all'

  if (loading && data.length === 0) {
    return <UsersTableSkeleton />
  }

  return (
    <>
    <div className="w-full space-y-4">
      {/* Filters and Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:flex-1">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search users by name or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex gap-2">
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="manager">Manager</SelectItem>
              <SelectItem value="sales_rep">Sales Rep</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button variant="ghost" onClick={clearFilters} size="sm">
              <X className="h-4 w-4" />
              Clear
            </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                Columns <ChevronDown className="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {table
                .getAllColumns()
                .filter((column) => column.getCanHide())
                .map((column) => {
                  return (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      className="capitalize"
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) =>
                        column.toggleVisibility(!!value)
                      }
                    >
                      {column.id}
                    </DropdownMenuCheckboxItem>
                  )
                })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        </div>

        {/* Create User Button */}
        {canCreateUsers && (
          <Button onClick={handleCreateUser} className="shrink-0">
            <Plus className="h-4 w-4 mr-2" />
            Create User
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={index}>
                  {columns.map((_, colIndex) => (
                    <TableCell key={colIndex}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  No users found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between space-x-2 py-4">
        <div className="flex-1 text-sm text-muted-foreground">
          {table.getFilteredSelectedRowModel().rows.length} of{" "}
          {pagination.total} user(s) selected.
        </div>
        <div className="flex items-center space-x-6 lg:space-x-8">
          <div className="flex items-center space-x-2">
            <p className="text-sm font-medium">Rows per page</p>
            <Select
              value={pagination.limit.toString()}
              onValueChange={(value) => {
                setPagination(prev => ({
                  ...prev,
                  limit: parseInt(value),
                  page: 1
                }))
              }}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue placeholder={pagination.limit} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 20, 30, 40, 50].map((pageSize) => (
                  <SelectItem key={pageSize} value={`${pageSize}`}>
                    {pageSize}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex w-[100px] items-center justify-center text-sm font-medium">
            Page {pagination.page} of {pagination.totalPages}
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => setPagination(prev => ({ ...prev, page: 1 }))}
              disabled={pagination.page === 1}
            >
              <span className="sr-only">Go to first page</span>
              {'<<'}
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
              disabled={pagination.page === 1}
            >
              <span className="sr-only">Go to previous page</span>
              {'<'}
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))}
              disabled={pagination.page === pagination.totalPages}
            >
              <span className="sr-only">Go to next page</span>
              {'>'}
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => setPagination(prev => ({ ...prev, page: prev.totalPages }))}
              disabled={pagination.page === pagination.totalPages}
            >
              <span className="sr-only">Go to last page</span>
              {'>>'}
            </Button>
          </div>
        </div>
      </div>
    </div>

      {/* Edit User Dialog */}
      <UserEditDialog
        user={selectedUser}
        mode={dialogMode}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onUserUpdated={handleUserUpdated}
        availableRoles={availableRoles}
      />

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        user={selectedUser}
        open={confirmDialogOpen}
        onOpenChange={setConfirmDialogOpen}
        action={confirmAction}
        onConfirm={handleConfirmAction}
      />
    </>
  )
}

function UsersTableSkeleton() {
  return (
    <div className="w-full space-y-4">
      {/* Filters skeleton */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Skeleton className="h-10 flex-1" />
        <div className="flex gap-2">
          <Skeleton className="h-10 w-[140px]" />
          <Skeleton className="h-10 w-[140px]" />
          <Skeleton className="h-10 w-[100px]" />
        </div>
      </div>

      {/* Table skeleton */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {Array.from({ length: 6 }).map((_, index) => (
                <TableHead key={index}>
                  <Skeleton className="h-4 w-full" />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 10 }).map((_, index) => (
              <TableRow key={index}>
                {Array.from({ length: 6 }).map((_, colIndex) => (
                  <TableCell key={colIndex}>
                    <Skeleton className="h-4 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination skeleton */}
      <div className="flex items-center justify-between space-x-2 py-4">
        <Skeleton className="h-4 w-32" />
        <div className="flex items-center space-x-6">
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-4 w-24" />
          <div className="flex items-center space-x-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-8" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}