'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'

export function AdminBookingActions({ bookingId, status }: { bookingId: string; status: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function update(newStatus: string) {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error || 'Gagal memperbarui status')
        return
      }
      router.refresh()
    } catch {
      setError('Terjadi kesalahan koneksi')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Loader2 size={14} className="animate-spin text-gray-400" />

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-1.5">
        {status === 'PAID' && (
          <button onClick={() => update('COMPLETED')}
            className="text-xs px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors font-medium">
            Selesai
          </button>
        )}
        {status === 'PENDING' && (
          <button onClick={() => update('PAID')}
            className="text-xs px-2.5 py-1 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors font-medium">
            Konfirmasi
          </button>
        )}
        {['PENDING','PAID'].includes(status) && (
          <button onClick={() => update('CANCELLED')}
            className="text-xs px-2.5 py-1 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors font-medium">
            Batal
          </button>
        )}
      </div>
      {error && <span className="text-[10px] text-red-500">{error}</span>}
    </div>
  )
}
