'use client'
import { useState } from 'react'
import { Loader2, CheckCircle2, XCircle, Search } from 'lucide-react'
import { formatRupiah } from '@/lib/utils'

interface ValidateResult {
  id: string
  status: string
  startTime: string
  endTime: string
  totalPrice: number
  field: { name: string; type: string }
  user: { name: string | null; email: string }
}

export default function ScannerPage() {
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ValidateResult | null>(null)
  const [error, setError] = useState('')
  const [checkedIn, setCheckedIn] = useState(false)

  async function handleValidate() {
    if (!token.trim()) return
    setLoading(true); setResult(null); setError(''); setCheckedIn(false)
    try {
      const res = await fetch('/api/bookings/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.trim() }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Token tidak valid'); return }
      setResult(data.booking)
    } catch {
      setError('Terjadi kesalahan koneksi. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  async function handleCheckIn() {
    if (!result) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/bookings/${result.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'COMPLETED', checkedInAt: true }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error || 'Gagal melakukan check-in')
        return
      }
      setCheckedIn(true)
    } catch {
      setError('Terjadi kesalahan koneksi. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-800 mb-5">Scanner QR Code</h1>

      <div className="max-w-md">
        {/* QR Frame */}
        <div className="bg-gradient-to-br from-[#085041] to-[#1D9E75] rounded-2xl p-6 mb-5 text-center">
          <div className="text-white font-semibold mb-1">Scan Tiket</div>
          <p className="text-white/60 text-xs mb-4">Arahkan kamera ke QR code tiket pelanggan</p>
          <div className="w-44 h-44 mx-auto border-2 border-white/40 rounded-2xl flex items-center justify-center relative mb-4 bg-white/5">
            <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-white rounded-tl-lg" />
            <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-white rounded-tr-lg" />
            <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-white rounded-bl-lg" />
            <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-white rounded-br-lg" />
            <span className="text-4xl">📱</span>
          </div>
          <p className="text-white/50 text-xs">Kamera QR akan tersedia di versi produksi</p>
        </div>

        {/* Manual input */}
        <div className="bg-white border border-gray-100 rounded-xl p-4 mb-4">
          <label className="block text-xs font-semibold text-gray-600 mb-2">Masukkan Token Manual</label>
          <div className="flex gap-2">
            <input
              value={token} onChange={e => setToken(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleValidate()}
              placeholder="Tempel token QR di sini..."
              className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1D9E75] font-mono"
            />
            <button onClick={handleValidate} disabled={loading || !token.trim()}
              className="px-4 py-2 bg-[#1D9E75] text-white rounded-xl hover:bg-[#085041] transition-colors disabled:opacity-50 flex items-center gap-1.5">
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 bg-red-50 border border-red-100 rounded-xl p-4 mb-4">
            <XCircle size={20} className="text-red-500 flex-shrink-0" />
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Result */}
        {result && (
          <div className={`border rounded-xl p-4 ${checkedIn ? 'bg-blue-50 border-blue-200' : 'bg-[#E1F5EE] border-[#9FE1CB]'}`}>
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="font-bold text-gray-800">{result.user.name}</div>
                <div className="text-xs text-gray-500">{result.user.email}</div>
              </div>
              {checkedIn ? (
                <span className="text-xs bg-blue-100 text-blue-700 px-2.5 py-1 rounded-full font-medium flex items-center gap-1">
                  <CheckCircle2 size={12} /> Check-in
                </span>
              ) : (
                <span className="text-xs bg-green-100 text-green-700 px-2.5 py-1 rounded-full font-medium">✓ Valid</span>
              )}
            </div>
            <div className="space-y-1.5 text-sm text-gray-700 mb-4">
              <div><span className="text-gray-400">Lapangan:</span> {result.field.name} — {result.field.type}</div>
              <div><span className="text-gray-400">Waktu:</span> {new Date(result.startTime).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})} – {new Date(result.endTime).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</div>
              <div><span className="text-gray-400">Total:</span> <span className="font-semibold text-[#1D9E75]">{formatRupiah(result.totalPrice)}</span></div>
            </div>
            {!checkedIn && (
              <div className="flex gap-2">
                <button onClick={handleCheckIn} disabled={loading}
                  className="flex-1 bg-[#1D9E75] text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-[#085041] transition-colors flex items-center justify-center gap-2">
                  {loading && <Loader2 size={13} className="animate-spin" />}
                  ✅ Check-in Pelanggan
                </button>
                <button onClick={() => { setResult(null); setToken('') }}
                  className="px-4 py-2.5 bg-red-50 text-red-600 rounded-xl text-sm font-medium hover:bg-red-100 transition-colors">
                  Tolak
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
