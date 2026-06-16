'use client'
import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Eye, EyeOff, Loader2 } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await signIn('credentials', { email, password, redirect: false })
      if (res?.error) { setError('Email atau password salah'); return }
      router.push('/')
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
          <p className="text-gray-500 text-sm mt-1">Masuk ke akun Anda</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
              placeholder="email@example.com"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1D9E75] transition-colors" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Password</label>
            <div className="relative">
              <input type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required
                placeholder="••••••••"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1D9E75] transition-colors pr-10" />
              <button type="button" onClick={() => setShow(!show)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                {show ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {error && <p className="text-red-500 text-xs bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

          <button type="submit" disabled={loading}
            className="w-full bg-[#1D9E75] text-white py-2.5 rounded-xl text-sm font-medium hover:bg-[#085041] transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
            {loading && <Loader2 size={15} className="animate-spin" />}
            Masuk
          </button>
        </form>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-100" /></div>
          <div className="relative text-center text-xs text-gray-400 bg-white px-2 w-fit mx-auto">atau coba demo</div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => { setEmail('admin@futsalgo.com'); setPassword('admin123') }}
            className="text-xs py-2 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors">
            Admin Demo
          </button>
          <button onClick={() => { setEmail('user@futsalgo.com'); setPassword('user123') }}
            className="text-xs py-2 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors">
            User Demo
          </button>
        </div>

        <p className="text-center text-xs text-gray-500 mt-5">
          Belum punya akun?{' '}
          <Link href="/register" className="text-[#1D9E75] font-medium">Daftar</Link>
        </p>
      </div>
    </div>
  )
}
