import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import crypto from 'crypto'

// How long an unpaid (PENDING) booking keeps holding its slot before it's
// treated as abandoned and the slot becomes available again.
const PENDING_HOLD_MINUTES = 10

/** Prisma OR-condition matching bookings that currently occupy a slot. */
function activeBookingFilter() {
  const pendingCutoff = new Date(Date.now() - PENDING_HOLD_MINUTES * 60 * 1000)
  return [
    { status: 'PAID' as const },
    { status: 'PENDING' as const, createdAt: { gte: pendingCutoff } },
  ]
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const fieldId = searchParams.get('fieldId')
  const date = searchParams.get('date')

  if (fieldId && date) {
    const start = new Date(date)
    if (isNaN(start.getTime())) {
      return NextResponse.json({ error: 'Tanggal tidak valid' }, { status: 400 })
    }
    start.setHours(0, 0, 0, 0)
    const end = new Date(date)
    end.setHours(23, 59, 59, 999)
    const bookings = await prisma.booking.findMany({
      where: {
        fieldId,
        startTime: { gte: start, lte: end },
        OR: activeBookingFilter(),
      },
      select: { startTime: true, endTime: true, status: true },
    })
    return NextResponse.json(bookings)
  }

  // User's own bookings or admin all bookings
  const where = session.user.role === 'ADMIN' ? {} : { userId: session.user.id }
  const bookings = await prisma.booking.findMany({
    where,
    include: { field: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(bookings)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { fieldId, startTime, endTime } = await req.json()

  if (!fieldId || !startTime || !endTime) {
    return NextResponse.json({ error: 'Data booking tidak lengkap' }, { status: 400 })
  }

  const start = new Date(startTime)
  const end = new Date(endTime)

  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
    return NextResponse.json({ error: 'Waktu booking tidak valid' }, { status: 400 })
  }
  if (start < new Date()) {
    return NextResponse.json({ error: 'Tidak dapat memesan untuk waktu yang sudah lewat' }, { status: 400 })
  }

  const field = await prisma.field.findUnique({ where: { id: fieldId } })
  if (!field) return NextResponse.json({ error: 'Lapangan tidak ditemukan' }, { status: 404 })
  if (!field.isActive) return NextResponse.json({ error: 'Lapangan tidak tersedia untuk booking' }, { status: 400 })

  // Check for overlapping bookings (double booking prevention)
  const overlap = await prisma.booking.findFirst({
    where: {
      fieldId,
      AND: [
        { OR: activeBookingFilter() },
        {
          OR: [
            { startTime: { lt: end, gte: start } },
            { endTime: { gt: start, lte: end } },
            { startTime: { lte: start }, endTime: { gte: end } },
          ],
        },
      ],
    },
  })
  if (overlap) {
    return NextResponse.json({ error: 'Slot sudah terpesan, silakan pilih waktu lain' }, { status: 409 })
  }

  const hours = (end.getTime() - start.getTime()) / 3600000
  const totalPrice = Math.round(field.pricePerHour * hours)
  const qrCodeToken = crypto.randomBytes(16).toString('hex')

  const booking = await prisma.booking.create({
    data: {
      fieldId,
      userId: session.user.id,
      startTime: start,
      endTime: end,
      totalPrice,
      status: 'PENDING',
      qrCodeToken,
    },
    include: { field: true },
  })
  return NextResponse.json(booking)
}
