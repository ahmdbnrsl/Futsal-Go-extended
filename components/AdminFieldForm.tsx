'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, X, Plus, Pencil } from 'lucide-react'

interface Field { id: string; name: string; type: string; pricePerHour: number; description?: string | null; isActive: boolean }

export function AdminFieldForm({ field }: { field?: Field }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    name: field?.name || '',
    type: field?.type || 'Vinyl',
    pricePerHour: field?.pricePerHour || 100000,
    description: field?.description || '',
    isActive: field?.isActive ?? true,
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const url = field ? `/api/fields/${field.id}` : '/api/fields'
    const method = field ? 'PUT' : 'POST'
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error || 'Gagal menyimpan lapangan, silakan coba lagi.')
        return
      }
      setOpen(false)
      router.refresh()
    } catch {
      setError('Terjadi kesalahan koneksi. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  const types = ['Vinyl','Sintetis','Rumput Alami','Parket','Indoor']

  return (
    <>
      <button onClick={() => { setOpen(true); setError(null) }}
        className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-xl font-medium transition-colors ${
          field ? 'bg-gray-100 text-gray-600 hover:bg-gray-200' : 'bg-[#1D9E75] text-white hover:bg-[#085041]'
        }`}>
        {field ? <><Pencil size={13}/> Edit</> : <><Plus size={15}/> Tambah Lapangan</>}
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold text-gray-800">{field ? 'Edit Lapangan' : 'Tambah Lapangan Baru'}</h2>
              <button onClick={() => setOpen(false)}><X size={18} className="text-gray-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Nama Lapangan</label>
                <input value={form.name} onChange={e => setForm({...form,name:e.target.value})} required
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1D9E75]" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Jenis Permukaan</label>
                <select value={form.type} onChange={e => setForm({...form,type:e.target.value})}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1D9E75] bg-white">
                  {types.map(t=><option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Harga per Jam (Rp)</label>
                <input type="number" value={form.pricePerHour} onChange={e => setForm({...form,pricePerHour:Number(e.target.value)})} required
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1D9E75]" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Deskripsi</label>
                <textarea value={form.description} onChange={e => setForm({...form,description:e.target.value})} rows={2}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1D9E75] resize-none" />
              </div>
              {field && (
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={form.isActive} onChange={e=>setForm({...form,isActive:e.target.checked})} className="rounded" />
                  Lapangan aktif
                </label>
              )}
              {error && <p className="text-red-500 text-xs bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => setOpen(false)}
                  className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50">Batal</button>
                <button type="submit" disabled={loading}
                  className="flex-1 py-2.5 bg-[#1D9E75] text-white rounded-xl text-sm font-medium hover:bg-[#085041] flex items-center justify-center gap-2 disabled:opacity-60">
                  {loading && <Loader2 size={13} className="animate-spin"/>}
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
