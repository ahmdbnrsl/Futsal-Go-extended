'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toDataURL } from 'qrcode'
import { Loader2, QrCode, X, CreditCard } from 'lucide-react'
import { waitForSnap } from '@/lib/snap'

interface Props {
  bookingId: string
  status: string
  qrCodeToken: string | null
}

export default function BookingHistoryActions({ bookingId, status, qrCodeToken }: Props) {
  const router = useRouter()
  const [qrUrl, setQrUrl] = useState<string | null>(null)
  const [loadingQr, setLoadingQr] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (status !== 'PENDING' && !(status === 'PAID' && qrCodeToken)) return null

  async function toggleQr() {
    setError(null)
    if (qrUrl) { setQrUrl(null); return }
    if (!qrCodeToken) return
    setLoadingQr(true)
    try {
      const url = await toDataURL(qrCodeToken, { width: 200, margin: 1 })
      setQrUrl(url)
    } catch {
      setError('Gagal membuat QR code')
    } finally {
      setLoadingQr(false)
    }
  }

  async function handleCancel() {
    if (!confirm('Batalkan booking ini?')) return
    setError(null)
    setCancelling(true)
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Gagal membatalkan booking')
        return
      }
      router.refresh()
    } catch {
      setError('Terjadi kesalahan koneksi')
    } finally {
      setCancelling(false)
    }
  }

  async function handlePay() {
    setError(null)
    setPaying(true)
    try {
      const res = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId }),
      })
      const data = await res.json()
      if (!res.ok || !data.snapToken) {
        setError(data.error || 'Gagal memulai pembayaran')
        return
      }
      const ready = await waitForSnap()
      if (ready && typeof window !== 'undefined' && window.snap) {
        window.snap.pay(data.snapToken, {
          onSuccess: () => router.refresh(),
          onPending: () => router.refresh(),
          onError: () => setError('Pembayaran gagal, silakan coba lagi'),
        })
      } else {
        setError('Popup pembayaran belum siap, silakan coba lagi sebentar.')
      }
    } catch {
      setError('Terjadi kesalahan koneksi')
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className="mt-2 flex flex-col gap-2 w-full">
      <div className="flex flex-wrap items-center gap-2">
        {status === 'PAID' && qrCodeToken && (
          <button onClick={toggleQr} disabled={loadingQr}
            className="flex items-center gap-1 text-xs font-medium text-[#1D9E75] border border-[#1D9E75]/30 rounded-lg px-2.5 py-1 hover:bg-[#E1F5EE] transition-colors disabled:opacity-60">
            {loadingQr ? <Loader2 size={12} className="animate-spin" /> : <QrCode size={12} />}
            {qrUrl ? 'Sembunyikan QR' : 'Tampilkan QR Check-in'}
          </button>
        )}
        {status === 'PENDING' && (
          <>
            <button onClick={handlePay} disabled={paying}
              className="flex items-center gap-1 text-xs font-medium text-white bg-[#1D9E75] rounded-lg px-2.5 py-1 hover:bg-[#085041] transition-colors disabled:opacity-60">
              {paying ? <Loader2 size={12} className="animate-spin" /> : <CreditCard size={12} />}
              Bayar Sekarang
            </button>
            <button onClick={handleCancel} disabled={cancelling}
              className="flex items-center gap-1 text-xs font-medium text-red-600 border border-red-200 rounded-lg px-2.5 py-1 hover:bg-red-50 transition-colors disabled:opacity-60">
              {cancelling ? <Loader2 size={12} className="animate-spin" /> : <X size={12} />}
              Batalkan
            </button>
          </>
        )}
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
      {qrUrl && (
        <div className="bg-white border border-gray-100 rounded-xl p-3 inline-flex flex-col items-center gap-1 self-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrUrl} alt="QR Check-in" width={160} height={160} />
          <span className="text-[10px] text-gray-400">Tunjukkan QR ini ke petugas saat check-in</span>
        </div>
      )}
    </div>
  )
}
