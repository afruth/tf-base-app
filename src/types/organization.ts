// Client-safe organization types (no Prisma dependencies)

// Base Organization type (client-safe, matches Prisma model structure)
export interface Organization {
  id: string
  name: string
  domain: string | null
  industry: string | null
  size: string | null
  createdAt: string
  updatedAt: string
}

// Company Context types for React components
export interface CompanyContextType {
  organization: Organization | null
  isLoading: boolean
  error: string | null
  refetch: () => Promise<void>
}

// API response types
export interface OrganizationApiResponse {
  id: string
  name: string
  domain: string | null
  industry: string | null
  size: string | null
  createdAt: string
  updatedAt: string
}

export interface OrganizationApiError {
  error: string
}

// Organization creation input (excludes auto-generated fields)
export type CreateOrganizationInput = {
  name: string
  domain?: string
  industry?: OrganizationIndustry
  size?: OrganizationSize
}

// Organization update input (all fields optional except id)
export type UpdateOrganizationInput = Partial<CreateOrganizationInput> & {
  id: string
}

// Organization industry options
export enum OrganizationIndustry {
  TECHNOLOGY = "Technology",
  HEALTHCARE = "Healthcare",
  FINANCE = "Finance",
  EDUCATION = "Education",
  MANUFACTURING = "Manufacturing",
  RETAIL = "Retail",
  CONSULTING = "Consulting",
  REAL_ESTATE = "Real Estate",
  LEGAL = "Legal",
  MARKETING = "Marketing",
  NON_PROFIT = "Non-profit",
  OTHER = "Other"
}

// Organization size options
export enum OrganizationSize {
  STARTUP = "1-10",
  SMALL = "11-50",
  MEDIUM = "51-200",
  LARGE = "201-1000",
  ENTERPRISE = "1000+"
}

// Helper type for organization selection in UI
export type OrganizationSelectOption = {
  value: string
  label: string
}

// Domain validation helper type
export type OrganizationDomain = {
  domain: string
  isValid: boolean
}