import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { snap } from '@/lib/midtrans'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { bookingId } = await req.json()
  if (!bookingId) {
    return NextResponse.json({ error: 'bookingId wajib diisi' }, { status: 400 })
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { field: true, user: true },
  })
  if (!booking) return NextResponse.json({ error: 'Booking not found' }, { status: 404 })

  const isOwner = booking.userId === session.user.id
  if (!isOwner && session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  if (booking.status !== 'PENDING') {
    return NextResponse.json({ error: 'Booking ini tidak memerlukan pembayaran' }, { status: 400 })
  }

  // Re-use the existing order if a Snap token was already issued for this booking
  const orderId = booking.paymentId || `FG-${booking.id.slice(0, 8).toUpperCase()}-${Date.now()}`

  const parameter = {
    transaction_details: {
      order_id: orderId,
      gross_amount: booking.totalPrice,
    },
    customer_details: {
      first_name: booking.user.name || 'Customer',
      email: booking.user.email,
    },
    item_details: [{
      id: booking.fieldId,
      price: booking.field.pricePerHour,
      quantity: Math.round(booking.totalPrice / booking.field.pricePerHour),
      name: `${booking.field.name} (${booking.field.type})`,
    }],
  }

  try {
    const transaction = await snap.createTransaction(parameter)
    await prisma.booking.update({
      where: { id: bookingId },
      data: { paymentId: orderId, snapToken: transaction.token },
    })
    return NextResponse.json({ snapToken: transaction.token, orderId })
  } catch (err) {
    console.error('Midtrans createTransaction error:', err)
    return NextResponse.json(
      { error: 'Gagal membuat transaksi pembayaran. Silakan coba lagi.' },
      { status: 502 }
    )
  }
}
