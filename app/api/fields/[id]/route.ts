import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }
  const { id } = await params
  const { name, type, pricePerHour, description, isActive } = await req.json()
  const price = Number(pricePerHour)
  if (!name || !type || isNaN(price) || price <= 0) {
    return NextResponse.json({ error: 'Data lapangan tidak valid' }, { status: 400 })
  }

  const existing = await prisma.field.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Lapangan tidak ditemukan' }, { status: 404 })

  const field = await prisma.field.update({
    where: { id },
    data: { name, type, pricePerHour: price, description: description || null, isActive: !!isActive },
  })
  return NextResponse.json(field)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }
  const { id } = await params

  const existing = await prisma.field.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Lapangan tidak ditemukan' }, { status: 404 })

  await prisma.field.update({ where: { id }, data: { isActive: false } })
  return NextResponse.json({ success: true })
}
