import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }
  const { token } = await req.json()
  if (!token || typeof token !== 'string') {
    return NextResponse.json({ error: 'Token tidak valid' }, { status: 400 })
  }
  const booking = await prisma.booking.findUnique({
    where: { qrCodeToken: token },
    include: { field: true, user: { select: { name: true, email: true } } },
  })
  if (!booking) return NextResponse.json({ error: 'QR code tidak valid' }, { status: 404 })
  if (booking.status === 'COMPLETED') {
    return NextResponse.json({ error: 'Tiket ini sudah digunakan untuk check-in', booking }, { status: 400 })
  }
  if (booking.status !== 'PAID') return NextResponse.json({ error: 'Booking belum dibayar', booking }, { status: 400 })
  return NextResponse.json({ valid: true, booking })
}
