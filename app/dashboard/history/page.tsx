import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatRupiah, formatDate, formatTime } from '@/lib/utils'
import { SNAP_SRC, SNAP_CLIENT_KEY } from '@/lib/snap'
import BookingHistoryActions from '@/components/BookingHistoryActions'
import Link from 'next/link'
import Script from 'next/script'

export default async function HistoryPage() {
  const session = await auth()
  const bookings = await prisma.booking.findMany({
    where: { userId: session!.user.id },
    include: { field: true },
    orderBy: { createdAt: 'desc' },
  })

  const statusConfig: Record<string, { label: string; cls: string }> = {
    PAID:      { label: 'Dibayar',    cls: 'bg-green-50 text-green-700' },
    PENDING:   { label: 'Pending',    cls: 'bg-amber-50 text-amber-700' },
    CANCELLED: { label: 'Dibatalkan', cls: 'bg-red-50 text-red-600' },
    COMPLETED: { label: 'Selesai',    cls: 'bg-blue-50 text-blue-700' },
  }

  return (
    <div>
      {SNAP_CLIENT_KEY && <Script src={SNAP_SRC} data-client-key={SNAP_CLIENT_KEY} strategy="afterInteractive" />}
      <h1 className="text-xl font-bold text-gray-800 mb-5">Riwayat Booking</h1>
      {bookings.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-2xl p-16 text-center">
          <div className="text-4xl mb-3">📋</div>
          <p className="text-gray-500 text-sm">Belum ada riwayat booking.</p>
          <Link href="/dashboard/booking" className="inline-block mt-4 bg-[#1D9E75] text-white px-5 py-2 rounded-xl text-sm font-medium">
            Booking Sekarang
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map(b => {
            const cfg = statusConfig[b.status]
            return (
              <div key={b.id} className="bg-white border border-gray-100 rounded-xl p-4 hover:shadow-sm transition-shadow">
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#E1F5EE] flex items-center justify-center text-lg flex-shrink-0">⚽</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-gray-800">{b.field.name} — {b.field.type}</div>
                    <div className="text-xs text-gray-400 mt-0.5">
                      {formatDate(b.startTime)} · {formatTime(b.startTime)} – {formatTime(b.endTime)}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${cfg.cls}`}>{cfg.label}</span>
                    <span className="text-sm font-bold text-[#1D9E75]">{formatRupiah(b.totalPrice)}</span>
                  </div>
                </div>
                <BookingHistoryActions bookingId={b.id} status={b.status} qrCodeToken={b.qrCodeToken} />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
