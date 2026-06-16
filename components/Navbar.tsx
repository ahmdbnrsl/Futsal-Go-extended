'use client'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'

export function Navbar() {
  const { data: session } = useSession()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const isAdmin = session?.user?.role === 'ADMIN'

  const userLinks = [
    { href: '/dashboard', label: 'Beranda' },
    { href: '/dashboard/booking', label: 'Booking' },
    { href: '/dashboard/history', label: 'Riwayat' },
  ]
  const adminLinks = [
    { href: '/admin', label: 'Dashboard' },
    { href: '/admin/bookings', label: 'Booking' },
    { href: '/admin/scanner', label: 'Scanner' },
    { href: '/admin/fields', label: 'Lapangan' },
    { href: '/admin/users', label: 'Pengguna' },
  ]
  const links = isAdmin ? adminLinks : userLinks

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href={isAdmin ? '/admin' : '/dashboard'} className="font-bold text-xl text-[#085041]" style={{fontFamily:'Syne,sans-serif'}}>
          Futsal<span className="text-[#1D9E75]">Go</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex gap-1">
          {links.map(l => (
            <Link
              key={l.href}
              href={l.href}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                pathname === l.href
                  ? 'bg-[#E1F5EE] text-[#085041]'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <span className="hidden md:block text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full font-medium">Admin</span>
          )}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#E1F5EE] flex items-center justify-center text-[#085041] font-semibold text-xs">
              {session?.user?.name?.charAt(0) || 'U'}
            </div>
            <span className="hidden md:block text-sm font-medium text-gray-700">{session?.user?.name}</span>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="hidden md:flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-500 transition-colors"
          >
            <LogOut size={15} />
          </button>
          <button className="md:hidden" onClick={() => setOpen(!open)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-3 flex flex-col gap-1">
          {links.map(l => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}
              className={`px-3 py-2 rounded-lg text-sm font-medium ${pathname === l.href ? 'bg-[#E1F5EE] text-[#085041]' : 'text-gray-600'}`}>
              {l.label}
            </Link>
          ))}
          <button onClick={() => signOut({ callbackUrl: '/login' })}
            className="flex items-center gap-2 px-3 py-2 text-sm text-red-500 mt-1">
            <LogOut size={14} /> Keluar
          </button>
        </div>
      )}
    </nav>
  )
}
