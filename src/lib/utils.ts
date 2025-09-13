// Re-export cn function from cn.ts to avoid duplication
export { cn } from "./cn"

/**
 * Parse pagination parameters from URL search params
 */
export function parsePaginationParams(searchParams: URLSearchParams) {
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
  const limit = Math.max(1, Math.min(100, parseInt(searchParams.get('limit') || '10', 10)))
  const offset = (page - 1) * limit

  return { page, limit, offset }
}
