import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'

export async function GET() {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayEnd = new Date()
  todayEnd.setHours(23, 59, 59, 999)

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59)

  const [todayRevenue, monthRevenue, activeBookings, totalUsers] = await Promise.all([
    prisma.booking.aggregate({
      where: { status: 'PAID', createdAt: { gte: today, lte: todayEnd } },
      _sum: { totalPrice: true },
    }),
    prisma.booking.aggregate({
      where: { status: 'PAID', createdAt: { gte: monthStart, lte: monthEnd } },
      _sum: { totalPrice: true },
    }),
    prisma.booking.count({ where: { status: { in: ['PENDING', 'PAID'] } } }),
    prisma.user.count({ where: { role: 'USER' } }),
  ])

  // Weekly revenue (last 7 days)
  const weeklyData = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    d.setHours(0, 0, 0, 0)
    const dEnd = new Date(d)
    dEnd.setHours(23, 59, 59, 999)
    const rev = await prisma.booking.aggregate({
      where: { status: 'PAID', createdAt: { gte: d, lte: dEnd } },
      _sum: { totalPrice: true },
    })
    weeklyData.push({ date: d.toISOString(), revenue: rev._sum.totalPrice || 0 })
  }

  return NextResponse.json({
    todayRevenue: todayRevenue._sum.totalPrice || 0,
    monthRevenue: monthRevenue._sum.totalPrice || 0,
    activeBookings,
    totalUsers,
    weeklyData,
  })
}
