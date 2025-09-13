// Organization context and RLS middleware for Prisma

/**
 * Organization context for Prisma middleware
 * This is set by the organization-context helpers before database operations
 */
export let currentOrganizationId: string | null = null
export let bypassOrganizationFilter: boolean = false

/**
 * Set the current organization context for database operations
 * This should be called at the beginning of API routes or server components
 */
export function setOrganizationContext(organizationId: string | null) {
  currentOrganizationId = organizationId
  bypassOrganizationFilter = false
}

/**
 * Enable bypass mode for system-level operations
 * Use with caution - only for administrative operations that need cross-organization access
 */
export function enableBypassMode() {
  bypassOrganizationFilter = true
}

/**
 * Disable bypass mode and clear organization context
 * Should be called after completing operations to prevent context leakage
 */
export function clearOrganizationContext() {
  currentOrganizationId = null
  bypassOrganizationFilter = false
}

/**
 * Models that should be filtered by organizationId
 * Add new models here as they're created with organization relationships
 */
export const ORGANIZATION_FILTERED_MODELS = new Set([
  'User',
  // Future models will be added here:
  // 'ClientCompany',
  // 'Deal',
  // 'PipelineStage',
  // 'DealActivity'
])

/**
 * Check if a model should be filtered by organizationId
 */
function shouldFilterByOrganization(model: string): boolean {
  return ORGANIZATION_FILTERED_MODELS.has(model) && !bypassOrganizationFilter
}

/**
 * Add organizationId filter to query arguments
 */
function addOrganizationFilter(args: any, organizationId: string) {
  if (!args.where) {
    args.where = {}
  }

  // Only add the filter if organizationId is not already specified
  if (args.where.organizationId === undefined) {
    args.where.organizationId = organizationId
  }
}

/**
 * Add organizationId to data for create operations
 */
function addOrganizationToData(args: any, organizationId: string) {
  if (!args.data) {
    return
  }

  // For single create operations
  if (typeof args.data === 'object' && !Array.isArray(args.data)) {
    if (args.data.organizationId === undefined) {
      args.data.organizationId = organizationId
    }
  }

  // For bulk create operations (createMany)
  if (Array.isArray(args.data)) {
    args.data = args.data.map((item: any) => ({
      ...item,
      organizationId: item.organizationId !== undefined ? item.organizationId : organizationId
    }))
  }
}

/**
 * Prisma middleware function for Row-Level Security
 * Automatically filters all queries by organizationId when context is set
 */
export const organizationMiddleware = async (params: any, next: any) => {
  const { model, action } = params

  // Skip if no model is specified or model doesn't need filtering
  if (!model || !shouldFilterByOrganization(model)) {
    return next(params)
  }

  // Skip if no organization context is set (system operations)
  if (!currentOrganizationId) {
    // In development, log a warning for operations without organization context
    if (process.env.NODE_ENV === 'development') {
      console.warn(`[RLS Warning] Database operation on ${model} without organization context:`, action)
    }
    return next(params)
  }

  // Apply organization filtering based on the action type
  switch (action) {
    case 'findMany':
    case 'findFirst':
    case 'findUnique':
    case 'findUniqueOrThrow':
    case 'findFirstOrThrow':
    case 'count':
    case 'aggregate':
    case 'groupBy':
      addOrganizationFilter(params.args, currentOrganizationId)
      break

    case 'create':
    case 'createMany':
      addOrganizationToData(params.args, currentOrganizationId)
      break

    case 'update':
    case 'updateMany':
    case 'upsert':
      addOrganizationFilter(params.args, currentOrganizationId)
      // For upsert, also add to create data
      if (action === 'upsert' && params.args.create) {
        addOrganizationToData({ data: params.args.create }, currentOrganizationId)
      }
      break

    case 'delete':
    case 'deleteMany':
      addOrganizationFilter(params.args, currentOrganizationId)
      break

    default:
      // Log unknown actions in development
      if (process.env.NODE_ENV === 'development') {
        console.warn(`[RLS] Unknown action ${action} for model ${model}`)
      }
      break
  }

  return next(params)
}

/**
 * Utility type for operations that bypass organization filtering
 */
export type SystemOperation<T> = () => Promise<T>

/**
 * Execute a function with bypass mode enabled
 * Automatically clears context after execution
 */
export async function withBypass<T>(operation: SystemOperation<T>): Promise<T> {
  const originalBypass = bypassOrganizationFilter
  const originalOrganizationId = currentOrganizationId

  try {
    enableBypassMode()
    return await operation()
  } finally {
    // Restore original context
    bypassOrganizationFilter = originalBypass
    currentOrganizationId = originalOrganizationId
  }
}

/**
 * Execute a function with specific organization context
 * Automatically clears context after execution
 */
export async function withOrganization<T>(
  organizationId: string,
  operation: SystemOperation<T>
): Promise<T> {
  const originalBypass = bypassOrganizationFilter
  const originalOrganizationId = currentOrganizationId

  try {
    setOrganizationContext(organizationId)
    return await operation()
  } finally {
    // Restore original context
    bypassOrganizationFilter = originalBypass
    currentOrganizationId = originalOrganizationId
  }
}