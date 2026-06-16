import { prisma } from '@/lib/prisma'
import { formatRupiah } from '@/lib/utils'
import { AdminFieldForm } from '@/components/AdminFieldForm'

export default async function AdminFieldsPage() {
  const fields = await prisma.field.findMany({ orderBy: { name: 'asc' } })

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold text-gray-800">Manajemen Lapangan</h1>
        <AdminFieldForm />
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {fields.map((f, i) => {
          const colors = ['from-[#085041] to-[#1D9E75]','from-[#185FA5] to-[#378ADD]','from-[#3B6D11] to-[#639922]']
          return (
            <div key={f.id} className="bg-white border border-gray-100 rounded-xl overflow-hidden">
              <div className={`h-24 bg-gradient-to-br ${colors[i%3]} flex items-center justify-center text-3xl`}>🥅</div>
              <div className="p-4">
                <div className="flex items-start justify-between mb-1">
                  <div>
                    <div className="font-bold text-gray-800">{f.name}</div>
                    <div className="text-xs text-gray-400">{f.type}</div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${f.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {f.isActive ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                {f.description && <p className="text-xs text-gray-500 mb-3 mt-1">{f.description}</p>}
                <div className="flex items-center justify-between mt-3">
                  <div className="text-base font-bold text-[#1D9E75]">{formatRupiah(f.pricePerHour)}<span className="text-xs font-normal text-gray-400">/jam</span></div>
                  <AdminFieldForm field={f} />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
