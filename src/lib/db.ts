import { PrismaClient } from '@prisma/client'
import {
  currentOrganizationId,
  bypassOrganizationFilter,
  ORGANIZATION_FILTERED_MODELS
} from './db-middleware'

const globalForPrisma = globalThis as unknown as {
  prisma: ExtendedPrismaClient | undefined
}

// Create a wrapper that adds organization filtering to all queries
function createExtendedPrismaClient() {
  const baseClient = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  })

  // For Prisma v6+, we need to intercept queries at the method level
  const extendedClient = baseClient.$extends({
    query: {
      // Apply organization filtering to User model
      user: {
        async findMany({ args, query }) {
          if (shouldApplyFilter('User')) {
            addOrganizationFilter(args)
          }
          return query(args)
        },
        async findFirst({ args, query }) {
          if (shouldApplyFilter('User')) {
            addOrganizationFilter(args)
          }
          return query(args)
        },
        async findUnique({ args, query }) {
          if (shouldApplyFilter('User')) {
            addOrganizationFilter(args)
          }
          return query(args)
        },
        async create({ args, query }) {
          if (shouldApplyFilter('User')) {
            addOrganizationToData(args)
          }
          return query(args)
        },
        async createMany({ args, query }) {
          if (shouldApplyFilter('User')) {
            addOrganizationToData(args)
          }
          return query(args)
        },
        async update({ args, query }) {
          if (shouldApplyFilter('User')) {
            addOrganizationFilter(args)
          }
          return query(args)
        },
        async updateMany({ args, query }) {
          if (shouldApplyFilter('User')) {
            addOrganizationFilter(args)
          }
          return query(args)
        },
        async delete({ args, query }) {
          if (shouldApplyFilter('User')) {
            addOrganizationFilter(args)
          }
          return query(args)
        },
        async deleteMany({ args, query }) {
          if (shouldApplyFilter('User')) {
            addOrganizationFilter(args)
          }
          return query(args)
        },
        async upsert({ args, query }) {
          if (shouldApplyFilter('User')) {
            addOrganizationFilter(args)
            if (args.create) {
              addOrganizationToData({ data: args.create })
            }
          }
          return query(args)
        },
      },
      // We'll add more models here as they're created
    },
  })

  return extendedClient
}

function shouldApplyFilter(model: string): boolean {
  return ORGANIZATION_FILTERED_MODELS.has(model) &&
         !bypassOrganizationFilter &&
         currentOrganizationId !== null
}

function addOrganizationFilter(args: any) {
  if (!args.where) {
    args.where = {}
  }
  if (args.where.organizationId === undefined && currentOrganizationId) {
    args.where.organizationId = currentOrganizationId
  }
}

function addOrganizationToData(args: any) {
  if (!args.data) {
    return
  }

  if (typeof args.data === 'object' && !Array.isArray(args.data)) {
    if (args.data.organizationId === undefined && currentOrganizationId) {
      args.data.organizationId = currentOrganizationId
    }
  }

  if (Array.isArray(args.data) && currentOrganizationId) {
    args.data = args.data.map((item: any) => ({
      ...item,
      organizationId: item.organizationId !== undefined ? item.organizationId : currentOrganizationId
    }))
  }
}

type ExtendedPrismaClient = ReturnType<typeof createExtendedPrismaClient>

export const prisma = globalForPrisma.prisma ?? createExtendedPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma