import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { formatRupiah, formatDate, formatTime } from '@/lib/utils'
import { Calendar, Clock, CreditCard, TrendingUp } from 'lucide-react'

export default async function DashboardPage() {
  const session = await auth()
  const userId = session!.user.id

  const [bookings, fields] = await Promise.all([
    prisma.booking.findMany({
      where: { userId },
      include: { field: true },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.field.findMany({ where: { isActive: true } }),
  ])

  const totalSpent = bookings.filter(b => b.status === 'PAID' || b.status === 'COMPLETED')
    .reduce((s, b) => s + b.totalPrice, 0)
  const hoursPlayed = bookings.filter(b => b.status === 'COMPLETED')
    .reduce((s, b) => s + (new Date(b.endTime).getTime() - new Date(b.startTime).getTime()) / 3600000, 0)
  const upcoming = bookings.find(b => b.status === 'PAID' && new Date(b.startTime) > new Date())

  const statusColor: Record<string, string> = {
    PAID: 'bg-green-50 text-green-700',
    PENDING: 'bg-amber-50 text-amber-700',
    CANCELLED: 'bg-red-50 text-red-600',
    COMPLETED: 'bg-blue-50 text-blue-700',
  }
  const statusLabel: Record<string, string> = {
    PAID: 'Dibayar', PENDING: 'Pending', CANCELLED: 'Dibatalkan', COMPLETED: 'Selesai'
  }

  const fieldColors = ['from-[#085041] to-[#1D9E75]', 'from-[#185FA5] to-[#85B7EB]', 'from-[#3B6D11] to-[#97C459]']

  return (
    <div>
      {/* Hero */}
      <div className="bg-gradient-to-br from-[#085041] to-[#1D9E75] rounded-2xl p-6 mb-6 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/5" />
        <div className="absolute right-16 -bottom-8 w-28 h-28 rounded-full bg-white/5" />
        <h1 className="text-2xl font-bold text-white mb-1">
          Halo, {session?.user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-white/70 text-sm mb-4">Siap main futsal hari ini?</p>
        <Link href="/dashboard/booking"
          className="inline-flex items-center gap-2 bg-white text-[#085041] px-4 py-2 rounded-xl text-sm font-semibold hover:bg-green-50 transition-colors">
          ⚽ Booking Sekarang
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { icon: <Calendar size={16}/>, label: 'Total Booking', value: bookings.length },
          { icon: <Clock size={16}/>, label: 'Jam Bermain', value: `${hoursPlayed}h` },
          { icon: <CreditCard size={16}/>, label: 'Total Bayar', value: formatRupiah(totalSpent).replace('Rp\u00a0','Rp ') },
          { icon: <TrendingUp size={16}/>, label: 'Upcoming', value: upcoming ? '1 booking' : 'Tidak ada' },
        ].map(s => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-xl p-4">
            <div className="flex items-center gap-2 text-gray-400 mb-2">{s.icon}<span className="text-xs">{s.label}</span></div>
            <div className="font-bold text-lg text-gray-800" style={{fontFamily:'Syne,sans-serif'}}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {/* Fields */}
        <div>
          <h2 className="font-bold text-base mb-3 text-gray-800">Lapangan Tersedia</h2>
          <div className="space-y-3">
            {fields.map((f, i) => (
              <Link key={f.id} href={`/dashboard/booking?fieldId=${f.id}`}
                className="flex items-center gap-4 bg-white border border-gray-100 rounded-xl p-4 hover:shadow-md transition-shadow group">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${fieldColors[i % 3]} flex items-center justify-center text-xl`}>🥅</div>
                <div className="flex-1">
                  <div className="font-semibold text-sm text-gray-800 group-hover:text-[#1D9E75] transition-colors">{f.name} — {f.type}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{f.description}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-[#1D9E75]">{formatRupiah(f.pricePerHour)}</div>
                  <div className="text-xs text-gray-400">/jam</div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent bookings */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-base text-gray-800">Booking Terbaru</h2>
            <Link href="/dashboard/history" className="text-xs text-[#1D9E75] font-medium">Lihat semua →</Link>
          </div>
          {bookings.length === 0 ? (
            <div className="bg-white border border-gray-100 rounded-xl p-8 text-center text-gray-400 text-sm">
              Belum ada booking. <Link href="/dashboard/booking" className="text-[#1D9E75]">Booking sekarang!</Link>
            </div>
          ) : (
            <div className="space-y-2">
              {bookings.slice(0, 4).map(b => (
                <div key={b.id} className="bg-white border border-gray-100 rounded-xl p-3.5 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#E1F5EE] flex items-center justify-center text-sm">⚽</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm text-gray-800 truncate">{b.field.name} — {b.field.type}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{formatTime(b.startTime)} – {formatTime(b.endTime)}</div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor[b.status]}`}>{statusLabel[b.status]}</span>
                    <span className="text-xs font-semibold text-[#1D9E75]">{formatRupiah(b.totalPrice)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
