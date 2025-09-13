import { PrismaClient } from '@prisma/client'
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
    update: {},
    create: {
      email: 'admin@demo.company',
      password: hashedPassword,
      name: 'Demo Admin',
      organizationId: demoOrganization.id,
    },
  })

  const demoUser = await prisma.user.upsert({
    where: { email: 'user@demo.company' },
    update: {},
    create: {
      email: 'user@demo.company',
      password: hashedPassword,
      name: 'Demo User',
      organizationId: demoOrganization.id,
    },
  })

  // Test organization users
  const testAdmin = await prisma.user.upsert({
    where: { email: 'admin@test.company' },
    update: {},
    create: {
      email: 'admin@test.company',
      password: hashedPassword,
      name: 'Test Admin',
      organizationId: testOrganization.id,
    },
  })

  // Acme organization users
  const acmeUser = await prisma.user.upsert({
    where: { email: 'john@acme.corp' },
    update: {},
    create: {
      email: 'john@acme.corp',
      password: hashedPassword,
      name: 'John Doe',
      organizationId: acmeOrganization.id,
    },
  })

  console.log('✅ Created users:', {
    demoAdmin: demoAdmin.id,
    demoUser: demoUser.id,
    testAdmin: testAdmin.id,
    acmeUser: acmeUser.id,
  })

  // Create an unassigned user (for testing migration scenarios)
  const unassignedUser = await prisma.user.upsert({
    where: { email: 'unassigned@example.com' },
    update: {},
    create: {
      email: 'unassigned@example.com',
      password: hashedPassword,
      name: 'Unassigned User',
      organizationId: null, // This user has no organization yet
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