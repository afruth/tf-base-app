import { PrismaClient, Role } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { OrganizationIndustry, OrganizationSize } from '../src/types/organization'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // Create default organizations for development and testing
  const demoOrganization = await prisma.organization.upsert({
    where: { domain: 'demo.company' },
    update: {},
    create: {
      name: 'Demo Organization',
      domain: 'demo.company',
      industry: OrganizationIndustry.TECHNOLOGY,
      size: OrganizationSize.MEDIUM,
    },
  })

  const testOrganization = await prisma.organization.upsert({
    where: { domain: 'test.company' },
    update: {},
    create: {
      name: 'Test Organization',
      domain: 'test.company',
      industry: OrganizationIndustry.CONSULTING,
      size: OrganizationSize.SMALL,
    },
  })

  const acmeOrganization = await prisma.organization.upsert({
    where: { domain: 'acme.corp' },
    update: {},
    create: {
      name: 'Acme Corporation',
      domain: 'acme.corp',
      industry: OrganizationIndustry.MANUFACTURING,
      size: OrganizationSize.LARGE,
    },
  })

  console.log('✅ Created organizations:', {
    demo: demoOrganization.id,
    test: testOrganization.id,
    acme: acmeOrganization.id,
  })

  // Create default users for each organization
  const hashedPassword = await bcrypt.hash('password123', 10)

  // Demo organization users
  const demoAdmin = await prisma.user.upsert({
    where: { email: 'admin@demo.company' },
    update: {
      role: Role.ADMIN,
      isActive: true,
    },
    create: {
      email: 'admin@demo.company',
      password: hashedPassword,
      name: 'Demo Admin',
      organizationId: demoOrganization.id,
      role: Role.ADMIN,
      isActive: true,
    },
  })

  const demoManager = await prisma.user.upsert({
    where: { email: 'manager@demo.company' },
    update: {
      role: Role.MANAGER,
      isActive: true,
    },
    create: {
      email: 'manager@demo.company',
      password: hashedPassword,
      name: 'Demo Manager',
      organizationId: demoOrganization.id,
      role: Role.MANAGER,
      isActive: true,
    },
  })

  const demoUser = await prisma.user.upsert({
    where: { email: 'user@demo.company' },
    update: {
      role: Role.SALES_REP,
      isActive: true,
    },
    create: {
      email: 'user@demo.company',
      password: hashedPassword,
      name: 'Demo Sales Rep',
      organizationId: demoOrganization.id,
      role: Role.SALES_REP,
      isActive: true,
    },
  })

  // Test organization users
  const testAdmin = await prisma.user.upsert({
    where: { email: 'admin@test.company' },
    update: {
      role: Role.ADMIN,
      isActive: true,
    },
    create: {
      email: 'admin@test.company',
      password: hashedPassword,
      name: 'Test Admin',
      organizationId: testOrganization.id,
      role: Role.ADMIN,
      isActive: true,
    },
  })

  // Acme organization users
  const acmeManager = await prisma.user.upsert({
    where: { email: 'manager@acme.corp' },
    update: {
      role: Role.MANAGER,
      isActive: true,
    },
    create: {
      email: 'manager@acme.corp',
      password: hashedPassword,
      name: 'Jane Manager',
      organizationId: acmeOrganization.id,
      role: Role.MANAGER,
      isActive: true,
    },
  })

  const acmeUser = await prisma.user.upsert({
    where: { email: 'john@acme.corp' },
    update: {
      role: Role.SALES_REP,
      isActive: true,
    },
    create: {
      email: 'john@acme.corp',
      password: hashedPassword,
      name: 'John Doe',
      organizationId: acmeOrganization.id,
      role: Role.SALES_REP,
      isActive: true,
    },
  })

  // Inactive user for testing
  const inactiveUser = await prisma.user.upsert({
    where: { email: 'inactive@acme.corp' },
    update: {
      role: Role.SALES_REP,
      isActive: false,
    },
    create: {
      email: 'inactive@acme.corp',
      password: hashedPassword,
      name: 'Inactive User',
      organizationId: acmeOrganization.id,
      role: Role.SALES_REP,
      isActive: false,
    },
  })

  console.log('✅ Created users:', {
    demoAdmin: demoAdmin.id,
    demoManager: demoManager.id,
    demoUser: demoUser.id,
    testAdmin: testAdmin.id,
    acmeManager: acmeManager.id,
    acmeUser: acmeUser.id,
    inactiveUser: inactiveUser.id,
  })

  // Create an unassigned user (for testing migration scenarios)
  const unassignedUser = await prisma.user.upsert({
    where: { email: 'unassigned@example.com' },
    update: {
      role: Role.SALES_REP,
      isActive: true,
    },
    create: {
      email: 'unassigned@example.com',
      password: hashedPassword,
      name: 'Unassigned User',
      organizationId: null, // This user has no organization yet
      role: Role.SALES_REP,
      isActive: true,
    },
  })

  console.log('✅ Created unassigned user:', unassignedUser.id)

  console.log('🎉 Database seed completed successfully!')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error('❌ Seed failed:', e)
    await prisma.$disconnect()
    process.exit(1)
  })