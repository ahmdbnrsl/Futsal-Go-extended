import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'

const VALID_STATUSES = ['PENDING', 'PAID', 'CANCELLED', 'COMPLETED'] as const

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  const { id } = await params
  const { status, checkedInAt } = await req.json()

  if (!VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: 'Status tidak valid' }, { status: 400 })
  }

  const existing = await prisma.booking.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ error: 'Booking tidak ditemukan' }, { status: 404 })
  }

  const booking = await prisma.booking.update({
    where: { id },
    data: { status, ...(checkedInAt && { checkedInAt: new Date() }) },
    include: { field: true, user: { select: { name: true, email: true } } },
  })
  return NextResponse.json(booking)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const existing = await prisma.booking.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ error: 'Booking tidak ditemukan' }, { status: 404 })
  }

  const isOwner = existing.userId === session.user.id
  const isAdmin = session.user.role === 'ADMIN'
  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  if (!['PENDING', 'PAID'].includes(existing.status)) {
    return NextResponse.json({ error: 'Booking ini tidak dapat dibatalkan' }, { status: 400 })
  }

  await prisma.booking.update({
    where: { id },
    data: { status: 'CANCELLED' },
  })
  return NextResponse.json({ success: true })
}
