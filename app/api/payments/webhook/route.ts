import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import crypto from 'crypto'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { order_id, status_code, gross_amount, signature_key, transaction_status, fraud_status } = body

  // Verify signature
  const serverKey = process.env.MIDTRANS_SERVER_KEY || ''
  const hash = crypto
    .createHash('sha512')
    .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
    .digest('hex')

  if (hash !== signature_key) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const booking = await prisma.booking.findFirst({ where: { paymentId: order_id } })
  if (!booking) return NextResponse.json({ error: 'Booking not found' }, { status: 404 })

  let status: 'PAID' | 'CANCELLED' | 'PENDING' = 'PENDING'
  if (transaction_status === 'capture' && fraud_status === 'accept') status = 'PAID'
  else if (transaction_status === 'settlement') status = 'PAID'
  else if (['cancel', 'deny', 'expire'].includes(transaction_status)) status = 'CANCELLED'

  await prisma.booking.update({ where: { id: booking.id }, data: { status } })
  return NextResponse.json({ success: true })
}
