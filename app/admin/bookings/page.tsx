import { prisma } from '@/lib/prisma'
import { formatRupiah, formatTime } from '@/lib/utils'
import { AdminBookingActions } from '@/components/AdminBookingActions'

export default async function AdminBookingsPage() {
  const bookings = await prisma.booking.findMany({
    include: { field: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  })

  const statusConfig: Record<string,{label:string;cls:string}> = {
    PAID:      {label:'Paid',      cls:'bg-green-50 text-green-700'},
    PENDING:   {label:'Pending',   cls:'bg-amber-50 text-amber-700'},
    CANCELLED: {label:'Cancelled', cls:'bg-red-50 text-red-600'},
    COMPLETED: {label:'Selesai',   cls:'bg-blue-50 text-blue-700'},
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold text-gray-800">Manajemen Booking</h1>
        <div className="text-sm text-gray-400">{bookings.length} total booking</div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {['ID','Pengguna','Lapangan','Waktu','Total','Status','Aksi'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {bookings.map(b => {
                const cfg = statusConfig[b.status]
                return (
                  <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-gray-400">#{b.id.slice(0,8)}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-800">{b.user.name}</div>
                      <div className="text-xs text-gray-400">{b.user.email}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{b.field.name} — {b.field.type}</td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      <div>{new Date(b.startTime).toLocaleDateString('id-ID',{day:'numeric',month:'short'})}</div>
                      <div className="text-xs text-gray-400">{formatTime(b.startTime)} – {formatTime(b.endTime)}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#1D9E75] whitespace-nowrap">{formatRupiah(b.totalPrice)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${cfg.cls}`}>{cfg.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <AdminBookingActions bookingId={b.id} status={b.status} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
