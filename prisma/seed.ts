import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const prisma = new PrismaClient({
  log: ['query'],
})

async function main() {
  // Seed admin
  const hashedPassword = await bcrypt.hash('admin123', 12)
  const masterAdmin = await prisma.user.upsert({
    where: { email: 'admin@futsalgo.com' },
    update: {},
    create: {
      name: 'Master Admin',
      email: 'admin@futsalgo.com',
      password: hashedPassword,
      role: 'ADMIN',
    },
  })

  console.log("✅ SELESAI! Admin dibuat:", masterAdmin.email);

  // Seed demo user
  const userPassword = await bcrypt.hash('user123', 12)
  const demoUser = await prisma.user.upsert({
    where: { email: 'user@futsalgo.com' },
    update: {},
    create: {
      name: 'Ahmad Beni Rusli',
      email: 'user@futsalgo.com',
      password: userPassword,
      role: 'USER',
      preferredPayment: 'GOPAY',
    },
  })

  // Seed fields
  const fieldA = await prisma.field.upsert({
    where: { id: 'field-a' },
    update: {},
    create: {
      id: 'field-a',
      name: 'Lapangan A',
      type: 'Vinyl',
      pricePerHour: 100000,
      description: 'Lapangan vinyl premium dengan pencahayaan LED',
    },
  })
  const fieldB = await prisma.field.upsert({
    where: { id: 'field-b' },
    update: {},
    create: {
      id: 'field-b',
      name: 'Lapangan B',
      type: 'Sintetis',
      pricePerHour: 120000,
      description: 'Lapangan sintetis standar turnamen',
    },
  })
  await prisma.field.upsert({
    where: { id: 'field-c' },
    update: {},
    create: {
      id: 'field-c',
      name: 'Lapangan C',
      type: 'Rumput Alami',
      pricePerHour: 90000,
      description: 'Lapangan rumput alami terawat',
    },
  })

  console.log('Seeded:', { masterAdmin, demoUser, fieldA, fieldB })
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
