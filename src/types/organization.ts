import { Organization, User } from "@prisma/client"

// Base Organization type from Prisma
export type { Organization } from "@prisma/client"

// Organization with relations
export type OrganizationWithUsers = Organization & {
  users: User[]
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