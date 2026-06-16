'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', email: '', password: '', preferredPayment: 'GOPAY' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const payments = ['GOPAY', 'DANA', 'OVO', 'QRIS', 'Bank Transfer (BCA)', 'Bank Transfer (Mandiri)']

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Gagal mendaftar, silakan coba lagi'); return }
      router.push('/login?registered=1')
    } catch {
      setError('Terjadi kesalahan koneksi. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F9F7] flex items-center justify-center p-4">
      <div className="bg-white border border-gray-200 rounded-2xl p-8 w-full max-w-sm shadow-sm">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-[#085041]" style={{fontFamily:'Syne,sans-serif'}}>
            Futsal<span className="text-[#1D9E75]">Go</span>
          </h1>
          <p className="text-gray-500 text-sm mt-1">Buat akun baru</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { key: 'name', label: 'Nama Lengkap', type: 'text', placeholder: 'John Doe' },
            { key: 'email', label: 'Email', type: 'email', placeholder: 'email@example.com' },
            { key: 'password', label: 'Password', type: 'password', placeholder: 'Min 8 karakter' },
          ].map(f => (
            <div key={f.key}>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">{f.label}</label>
              <input type={f.type} value={form[f.key as keyof typeof form]} required minLength={f.key === 'password' ? 8 : 1}
                onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                placeholder={f.placeholder}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1D9E75] transition-colors" />
            </div>
          ))}

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Metode Bayar Favorit</label>
            <select value={form.preferredPayment} onChange={e => setForm({ ...form, preferredPayment: e.target.value })}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1D9E75] transition-colors bg-white">
              {payments.map(p => <option key={p}>{p}</option>)}
            </select>
          </div>

          {error && <p className="text-red-500 text-xs bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

          <button type="submit" disabled={loading}
            className="w-full bg-[#1D9E75] text-white py-2.5 rounded-xl text-sm font-medium hover:bg-[#085041] transition-colors flex items-center justify-center gap-2">
            {loading && <Loader2 size={15} className="animate-spin" />}
            Daftar Sekarang
          </button>
        </form>

        <p className="text-center text-xs text-gray-500 mt-5">
          Sudah punya akun?{' '}
          <Link href="/login" className="text-[#1D9E75] font-medium">Masuk</Link>
        </p>
      </div>
    </div>
  )
}
