import { PrismaClient, UserRole } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const org = await prisma.organization.upsert({
    where: { slug: 'acme-corp' },
    update: {},
    create: {
      name: 'Acme Corp',
      slug: 'acme-corp',
      settings: { bookingDuration: 30, bufferTime: 10 }
    }
  })

  const adminPass = await bcrypt.hash('admin123', 10)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@acme.com' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@acme.com',
      password: adminPass,
      role: UserRole.ADMIN,
      organizationId: org.id
    }
  })

  const salesPass = await bcrypt.hash('sales123', 10)
  const sales1 = await prisma.user.upsert({
    where: { email: 'alice@acme.com' },
    update: {},
    create: {
      name: 'Alice Johnson',
      email: 'alice@acme.com',
      password: salesPass,
      role: UserRole.SALES,
      organizationId: org.id
    }
  })

  const sales2 = await prisma.user.upsert({
    where: { email: 'bob@acme.com' },
    update: {},
    create: {
      name: 'Bob Smith',
      email: 'bob@acme.com',
      password: salesPass,
      role: UserRole.SALES,
      organizationId: org.id
    }
  })

  const team = await prisma.team.upsert({
    where: { id: 'team-sales-001' },
    update: {},
    create: {
      id: 'team-sales-001',
      name: 'Sales Team',
      organizationId: org.id
    }
  })

  for (const user of [sales1, sales2]) {
    await prisma.teamMember.upsert({
      where: { teamId_userId: { teamId: team.id, userId: user.id } },
      update: {},
      create: { teamId: team.id, userId: user.id }
    })

    for (let day = 1; day <= 5; day++) {
      await prisma.availability.upsert({
        where: { userId_dayOfWeek: { userId: user.id, dayOfWeek: day } },
        update: {},
        create: {
          userId: user.id,
          dayOfWeek: day,
          startTime: '09:00',
          endTime: '17:00',
          timezone: 'America/New_York'
        }
      })
    }
  }

  console.log('Seed complete. Organization ID:', org.id)
}

main().catch(console.error).finally(() => prisma.$disconnect())
