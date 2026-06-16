'use client'
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Script from 'next/script'
import { formatRupiah } from '@/lib/utils'
import { SNAP_SRC, SNAP_CLIENT_KEY, waitForSnap } from '@/lib/snap'
import { Loader2, ChevronLeft, ChevronRight, AlertCircle, CheckCircle2 } from 'lucide-react'

interface Field { id: string; name: string; type: string; pricePerHour: number; description?: string }
interface BookedSlot { startTime: string; endTime: string; status: string }
interface BookingResult {
  id: string
  status: string
  startTime: string
  endTime: string
  totalPrice: number
  field: Field
}

type PaymentStatus = 'idle' | 'loading' | 'opened' | 'success' | 'pending' | 'closed' | 'error' | 'manual'

const HOURS = ['07','08','09','10','11','12','13','14','15','16','17','18','19','20','21','22']
const MAX_END_HOUR = 23 // operasional sampai jam 23:00
const DAYS = ['Min','Sen','Sel','Rab','Kam','Jum','Sab']
const MONTHS = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des']

function addDays(d: Date, n: number) { const r = new Date(d); r.setDate(r.getDate()+n); return r }

function BookingContent() {
  const searchParams = useSearchParams()
  const preFieldId = searchParams.get('fieldId')

  const [fields, setFields] = useState<Field[]>([])
  const [selectedField, setSelectedField] = useState<Field|null>(null)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [selectedHour, setSelectedHour] = useState<string|null>(null)
  const [duration, setDuration] = useState(1)
  const [bookedSlots, setBookedSlots] = useState<BookedSlot[]>([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState<BookingResult|null>(null)
  const [weekOffset, setWeekOffset] = useState(0)
  const [snapToken, setSnapToken] = useState<string|null>(null)
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('idle')

  const today = new Date(); today.setHours(0,0,0,0)
  const now = new Date()
  const weekStart = addDays(today, weekOffset*7)
  const weekDays = Array.from({length:7},(_,i)=>addDays(weekStart,i))
  const isToday = selectedDate.toDateString() === today.toDateString()

  useEffect(() => {
    fetch('/api/fields').then(r=>r.json()).then(data => {
      setFields(data)
      if (preFieldId) setSelectedField(data.find((f:Field)=>f.id===preFieldId)||null)
    })
  }, [preFieldId])

  useEffect(() => {
    if (!selectedField) return
    setLoading(true)
    const d = selectedDate.toISOString().split('T')[0]
    fetch(`/api/bookings?fieldId=${selectedField.id}&date=${d}`)
      .then(r=>r.json()).then(data=>{ setBookedSlots(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => { setBookedSlots([]); setLoading(false) })
  }, [selectedField, selectedDate])

  function isBooked(hour: string) {
    const slotStart = new Date(selectedDate)
    slotStart.setHours(parseInt(hour), 0, 0, 0)
    const slotEnd = new Date(slotStart); slotEnd.setHours(slotStart.getHours()+1)
    return bookedSlots.some(b => {
      const bs = new Date(b.startTime), be = new Date(b.endTime)
      return slotStart < be && slotEnd > bs
    })
  }

  function isPastHour(hour: string) {
    if (!isToday) return false
    const slotStart = new Date(selectedDate)
    slotStart.setHours(parseInt(hour), 0, 0, 0)
    return slotStart <= now
  }

  function isSelected(hour: string) {
    if (!selectedHour) return false
    const start = parseInt(selectedHour), curr = parseInt(hour)
    return curr >= start && curr < start + duration
  }

  function wouldOverlap(hour: string) {
    const start = parseInt(hour)
    if (start + duration > MAX_END_HOUR) return true
    for (let i = 0; i < duration; i++) {
      const h = String(start+i).padStart(2,'0')
      if (isBooked(h)) return true
    }
    return false
  }

  function isHourDisabled(hour: string) {
    return isBooked(hour) || isPastHour(hour) || wouldOverlap(hour)
  }

  // Reset jam terpilih kalau jadi tidak valid (mis. ganti durasi/tanggal)
  useEffect(() => {
    if (selectedHour && isHourDisabled(selectedHour)) {
      setSelectedHour(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duration, selectedDate, bookedSlots])

  async function initiatePayment(bookingId: string) {
    setPaymentStatus('loading')
    setSnapToken(null)
    try {
      const payRes = await fetch('/api/payments/create', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ bookingId })
      })
      const payData = await payRes.json()
      if (!payRes.ok || !payData.snapToken) {
        setPaymentStatus('error')
        return
      }
      setSnapToken(payData.snapToken)

      const ready = SNAP_CLIENT_KEY && await waitForSnap()
      if (ready && typeof window !== 'undefined' && window.snap) {
        setPaymentStatus('opened')
        window.snap.pay(payData.snapToken, {
          onSuccess: () => setPaymentStatus('success'),
          onPending: () => setPaymentStatus('pending'),
          onError: () => setPaymentStatus('error'),
          onClose: () => setPaymentStatus(s => s === 'opened' ? 'closed' : s),
        })
      } else {
        setPaymentStatus('manual')
      }
    } catch {
      setPaymentStatus('error')
    }
  }

  async function handleBook() {
    if (!selectedField || !selectedHour) return
    setSubmitting(true)
    const startTime = new Date(selectedDate)
    startTime.setHours(parseInt(selectedHour), 0, 0, 0)
    const endTime = new Date(startTime)
    endTime.setHours(startTime.getHours() + duration)

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ fieldId: selectedField.id, startTime: startTime.toISOString(), endTime: endTime.toISOString() })
      })
      const booking = await res.json()
      if (!res.ok) {
        alert(booking.error || 'Gagal membuat booking, silakan coba lagi.')
        return
      }
      setSuccess(booking)
      await initiatePayment(booking.id)
    } catch {
      alert('Terjadi kesalahan koneksi. Silakan coba lagi.')
    } finally {
      setSubmitting(false)
    }
  }

  const totalPrice = selectedField && selectedHour ? selectedField.pricePerHour * duration : 0

  if (success) {
    const start = new Date(success.startTime)
    const end = new Date(success.endTime)
    return (
      <div className="max-w-md mx-auto text-center py-10">
        {SNAP_CLIENT_KEY && <Script src={SNAP_SRC} data-client-key={SNAP_CLIENT_KEY} strategy="afterInteractive" />}
        <div className="text-5xl mb-4">✅</div>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Booking Berhasil!</h2>
        <p className="text-gray-500 text-sm mb-6">Booking dibuat. Lanjutkan pembayaran via Midtrans.</p>
        <div className="bg-[#E1F5EE] rounded-2xl p-5 mb-5 text-left">
          <div className="text-sm font-semibold text-[#085041] mb-3">{success.field?.name}</div>
          <div className="text-xs text-gray-600 space-y-1">
            <div>Tanggal: {start.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div>
            <div>Jam: {start.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})} – {end.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</div>
            <div className="font-semibold text-[#1D9E75] mt-2">Total: {formatRupiah(success.totalPrice)}</div>
          </div>
        </div>

        {paymentStatus === 'loading' && (
          <div className="flex items-center justify-center gap-2 text-sm text-gray-500 mb-4">
            <Loader2 size={15} className="animate-spin" /> Menyiapkan pembayaran...
          </div>
        )}

        {paymentStatus === 'opened' && (
          <div className="flex items-center justify-center gap-2 text-sm text-gray-500 mb-4">
            <Loader2 size={15} className="animate-spin" /> Selesaikan pembayaran di jendela yang terbuka...
          </div>
        )}

        {paymentStatus === 'success' && (
          <div className="flex items-center gap-3 bg-green-50 border border-green-100 rounded-xl p-4 mb-4 text-left">
            <CheckCircle2 size={20} className="text-green-500 flex-shrink-0" />
            <p className="text-green-700 text-sm">Pembayaran berhasil! Tiket QR kamu sudah aktif, cek di halaman Riwayat.</p>
          </div>
        )}

        {paymentStatus === 'pending' && (
          <div className="flex items-center gap-3 bg-amber-50 border border-amber-100 rounded-xl p-4 mb-4 text-left">
            <AlertCircle size={20} className="text-amber-500 flex-shrink-0" />
            <p className="text-amber-700 text-sm">Pembayaran sedang diproses. Status booking akan diperbarui otomatis setelah konfirmasi diterima.</p>
          </div>
        )}

        {(paymentStatus === 'closed' || paymentStatus === 'error') && (
          <div className="bg-red-50 border border-red-100 rounded-xl p-4 mb-4 text-left">
            <div className="flex items-center gap-3 mb-3">
              <AlertCircle size={20} className="text-red-500 flex-shrink-0" />
              <p className="text-red-700 text-sm">
                {paymentStatus === 'closed'
                  ? 'Kamu menutup jendela pembayaran sebelum selesai.'
                  : 'Gagal memuat pembayaran. Silakan coba lagi.'}
              </p>
            </div>
            <button onClick={() => initiatePayment(success.id)}
              className="w-full bg-red-600 text-white py-2 rounded-xl text-sm font-medium hover:bg-red-700 transition-colors">
              Coba Bayar Lagi
            </button>
          </div>
        )}

        {paymentStatus === 'manual' && snapToken && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 mb-4 text-left">
            <div className="font-semibold mb-1">Snap Token Pembayaran</div>
            <code className="text-xs break-all">{snapToken}</code>
            <div className="text-xs mt-2 text-amber-600">Popup pembayaran otomatis tidak tersedia. Gunakan token ini secara manual di Midtrans Snap (sandbox).</div>
          </div>
        )}

        <a href="/dashboard/history" className="inline-block bg-[#1D9E75] text-white px-6 py-2.5 rounded-xl text-sm font-medium">
          Lihat Riwayat →
        </a>
      </div>
    )
  }

  return (
    <div>
      {SNAP_CLIENT_KEY && <Script src={SNAP_SRC} data-client-key={SNAP_CLIENT_KEY} strategy="afterInteractive" />}
      <h1 className="text-xl font-bold text-gray-800 mb-5">Booking Lapangan</h1>

      {/* Field Selection */}
      <div className="mb-5">
        <h2 className="text-sm font-semibold text-gray-600 mb-2">1. Pilih Lapangan</h2>
        <div className="grid md:grid-cols-3 gap-3">
          {fields.map((f,i) => {
            const colors = ['from-[#085041] to-[#1D9E75]','from-[#185FA5] to-[#378ADD]','from-[#3B6D11] to-[#639922]']
            return (
              <button key={f.id} onClick={() => { setSelectedField(f); setSelectedHour(null) }}
                className={`text-left border rounded-xl overflow-hidden transition-all ${selectedField?.id===f.id ? 'border-[#1D9E75] ring-2 ring-[#1D9E75]/20' : 'border-gray-200 hover:border-gray-300'}`}>
                <div className={`h-16 bg-gradient-to-br ${colors[i%3]} flex items-center justify-center text-2xl`}>🥅</div>
                <div className="p-3 bg-white">
                  <div className="font-semibold text-sm text-gray-800">{f.name} — {f.type}</div>
                  <div className="text-xs text-[#1D9E75] font-semibold mt-0.5">{formatRupiah(f.pricePerHour)}/jam</div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {selectedField && (
        <>
          {/* Date Selection */}
          <div className="mb-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-gray-600">2. Pilih Tanggal</h2>
              <div className="flex gap-1">
                <button onClick={() => setWeekOffset(w=>Math.max(0,w-1))} disabled={weekOffset===0}
                  className="p-1 rounded-lg hover:bg-gray-100 disabled:opacity-30"><ChevronLeft size={16}/></button>
                <button onClick={() => setWeekOffset(w=>w+1)}
                  className="p-1 rounded-lg hover:bg-gray-100"><ChevronRight size={16}/></button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {weekDays.map(d => {
                const isTodayCell = d.toDateString()===today.toDateString()
                const isSel = d.toDateString()===selectedDate.toDateString()
                const isPast = d < today
                return (
                  <button key={d.toISOString()} disabled={isPast} onClick={() => { setSelectedDate(d); setSelectedHour(null) }}
                    className={`flex flex-col items-center py-2 rounded-xl text-xs font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed
                      ${isSel ? 'bg-[#1D9E75] text-white' : isTodayCell ? 'bg-[#E1F5EE] text-[#085041]' : 'bg-white border border-gray-100 text-gray-600 hover:border-[#1D9E75]'}`}>
                    <span className="text-[10px] opacity-70">{DAYS[d.getDay()]}</span>
                    <span className="text-sm font-bold">{d.getDate()}</span>
                    <span className="text-[10px] opacity-60">{MONTHS[d.getMonth()]}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Time Slots */}
          <div className="mb-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-gray-600">3. Pilih Jam & Durasi</h2>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-gray-500">Durasi:</span>
                {[1,2,3].map(d => (
                  <button key={d} onClick={() => setDuration(d)}
                    className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${duration===d ? 'bg-[#1D9E75] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                    {d}j
                  </button>
                ))}
              </div>
            </div>
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin text-[#1D9E75]" size={20}/></div>
            ) : (
              <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
                {HOURS.map(h => {
                  const booked = isBooked(h)
                  const past = isPastHour(h)
                  const selected = isSelected(h)
                  const blocked = !booked && !past && wouldOverlap(h)
                  const disabled = booked || past || blocked
                  return (
                    <button key={h} disabled={disabled}
                      onClick={() => setSelectedHour(selectedHour===h ? null : h)}
                      title={blocked ? 'Durasi tidak cukup untuk jam ini' : undefined}
                      className={`py-2.5 rounded-xl text-xs font-semibold border transition-all
                        ${selected ? 'bg-[#1D9E75] text-white border-[#1D9E75]' :
                          booked || past ? 'bg-red-50 text-red-300 border-red-100 cursor-not-allowed' :
                          blocked ? 'bg-amber-50 text-amber-300 border-amber-100 cursor-not-allowed' :
                          'bg-white text-gray-600 border-gray-200 hover:border-[#1D9E75] hover:text-[#1D9E75]'}`}>
                      {h}:00
                    </button>
                  )
                })}
              </div>
            )}
            <div className="flex flex-wrap gap-3 mt-3">
              {[['bg-white border-gray-200','Tersedia'],['bg-[#1D9E75] border-[#1D9E75]','Dipilih'],['bg-red-50 border-red-100','Terisi / Lewat'],['bg-amber-50 border-amber-100','Durasi tidak cukup']].map(([cls,lbl])=>(
                <div key={lbl} className="flex items-center gap-1.5 text-xs text-gray-500">
                  <div className={`w-4 h-4 rounded border ${cls}`}/>
                  {lbl}
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          {selectedHour && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5">
              <h3 className="font-semibold text-gray-800 mb-3">Ringkasan Pesanan</h3>
              <div className="space-y-2 text-sm text-gray-600 mb-4">
                <div className="flex justify-between"><span>Lapangan</span><span className="font-medium text-gray-800">{selectedField.name} — {selectedField.type}</span></div>
                <div className="flex justify-between"><span>Tanggal</span><span className="font-medium text-gray-800">{selectedDate.toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</span></div>
                <div className="flex justify-between"><span>Jam</span><span className="font-medium text-gray-800">{selectedHour}:00 – {String(parseInt(selectedHour)+duration).padStart(2,'0')}:00</span></div>
                <div className="flex justify-between"><span>Durasi</span><span className="font-medium text-gray-800">{duration} jam</span></div>
                <div className="border-t pt-2 mt-2 flex justify-between text-base font-bold text-[#085041]">
                  <span>Total</span><span>{formatRupiah(totalPrice)}</span>
                </div>
              </div>
              <button onClick={handleBook} disabled={submitting}
                className="w-full bg-[#1D9E75] text-white py-3 rounded-xl font-semibold text-sm hover:bg-[#085041] transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
                {submitting && <Loader2 size={15} className="animate-spin"/>}
                Pesan & Bayar Sekarang →
              </button>
              <p className="text-center text-xs text-gray-400 mt-2">⏱ Slot dikunci 10 menit setelah booking dibuat</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default function BookingPage() {
  return <Suspense fallback={<div className="flex justify-center py-10"><Loader2 className="animate-spin text-[#1D9E75]" size={24}/></div>}><BookingContent/></Suspense>
}
