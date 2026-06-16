import { prisma } from '@/lib/prisma'
import { formatRupiah } from '@/lib/utils'
import Link from 'next/link'
import { AdminRevenueChart } from '@/components/AdminRevenueChart'

export default async function AdminDashboard() {
  const today = new Date(); today.setHours(0,0,0,0)
  const todayEnd = new Date(); todayEnd.setHours(23,59,59,999)
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)

  const [todayRev, monthRev, activeBookings, totalUsers, recentBookings] = await Promise.all([
    prisma.booking.aggregate({ where: { status:'PAID', createdAt:{gte:today,lte:todayEnd} }, _sum:{totalPrice:true} }),
    prisma.booking.aggregate({ where: { status:'PAID', createdAt:{gte:monthStart} }, _sum:{totalPrice:true} }),
    prisma.booking.count({ where: { status:{in:['PENDING','PAID']} } }),
    prisma.user.count({ where: { role:'USER' } }),
    prisma.booking.findMany({
      include: { field:true, user:{select:{name:true}} },
      orderBy: { createdAt:'desc' },
      take: 8,
    }),
  ])

  // Weekly data
  const weekDays = ['Min','Sen','Sel','Rab','Kam','Jum','Sab']
  const dayRanges = Array.from({ length: 7 }, (_, idx) => {
    const i = 6 - idx
    const d = new Date(); d.setDate(d.getDate()-i); d.setHours(0,0,0,0)
    const de = new Date(d); de.setHours(23,59,59,999)
    return { d, de }
  })
  const weeklyData = await Promise.all(dayRanges.map(async ({ d, de }) => {
    const rev = await prisma.booking.aggregate({ where:{status:'PAID',createdAt:{gte:d,lte:de}}, _sum:{totalPrice:true} })
    return { day: weekDays[d.getDay()], revenue: rev._sum.totalPrice || 0 }
  }))

  const statusConfig: Record<string,{label:string;cls:string}> = {
    PAID:      {label:'Paid',      cls:'bg-green-50 text-green-700'},
    PENDING:   {label:'Pending',   cls:'bg-amber-50 text-amber-700'},
    CANCELLED: {label:'Cancelled', cls:'bg-red-50 text-red-600'},
    COMPLETED: {label:'Selesai',   cls:'bg-blue-50 text-blue-700'},
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold text-gray-800">Admin Dashboard</h1>
        <span className="text-xs text-gray-400">{new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label:'Pendapatan Hari Ini', value: formatRupiah(todayRev._sum.totalPrice||0), sub:'dari transaksi lunas', color:'text-[#1D9E75]' },
          { label:'Booking Aktif', value: String(activeBookings), sub:'pending + paid', color:'text-amber-600' },
          { label:'Pendapatan Bulan Ini', value: formatRupiah(monthRev._sum.totalPrice||0), sub:'akumulasi bulan ini', color:'text-blue-600' },
          { label:'Total Pengguna', value: String(totalUsers), sub:'akun terdaftar', color:'text-purple-600' },
        ].map(s => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-xl p-4">
            <div className="text-xs text-gray-400 mb-2">{s.label}</div>
            <div className={`font-bold text-lg ${s.color}`} style={{fontFamily:'Syne,sans-serif'}}>{s.value}</div>
            <div className="text-xs text-gray-400 mt-0.5">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {/* Chart */}
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <h2 className="font-semibold text-sm text-gray-700 mb-4">Pendapatan 7 Hari Terakhir</h2>
          <AdminRevenueChart data={weeklyData} />
        </div>

        {/* Recent bookings */}
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-sm text-gray-700">Booking Terbaru</h2>
            <Link href="/admin/bookings" className="text-xs text-[#1D9E75]">Lihat semua →</Link>
          </div>
          <div className="space-y-2">
            {recentBookings.map(b => {
              const cfg = statusConfig[b.status]
              return (
                <div key={b.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-800 truncate">{b.user.name}</div>
                    <div className="text-xs text-gray-400">{b.field.name} · {new Date(b.startTime).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${cfg.cls}`}>{cfg.label}</span>
                  <span className="text-xs font-semibold text-gray-700 flex-shrink-0">{formatRupiah(b.totalPrice)}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">
        {[
          {href:'/admin/bookings', emoji:'📋', label:'Kelola Booking'},
          {href:'/admin/scanner', emoji:'📱', label:'Scan QR Code'},
          {href:'/admin/fields', emoji:'🏟️', label:'Kelola Lapangan'},
          {href:'/admin/users', emoji:'👥', label:'Kelola Pengguna'},
        ].map(l => (
          <Link key={l.href} href={l.href}
            className="bg-white border border-gray-100 rounded-xl p-4 flex items-center gap-3 hover:border-[#1D9E75] hover:shadow-sm transition-all group">
            <span className="text-2xl">{l.emoji}</span>
            <span className="text-sm font-medium text-gray-700 group-hover:text-[#085041]">{l.label}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
