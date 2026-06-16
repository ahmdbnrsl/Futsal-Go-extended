import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'

export async function GET() {
  const fields = await prisma.field.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  })
  return NextResponse.json(fields)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }
  const { name, type, pricePerHour, description } = await req.json()
  const price = Number(pricePerHour)
  if (!name || !type || isNaN(price) || price <= 0) {
    return NextResponse.json({ error: 'Data lapangan tidak valid' }, { status: 400 })
  }
  const field = await prisma.field.create({
    data: { name, type, pricePerHour: price, description: description || null },
  })
  return NextResponse.json(field)
}
