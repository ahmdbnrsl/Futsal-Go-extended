import { auth } from '@/lib/auth'
import { NextResponse } from 'next/server'

export default auth((req) => {
  const { nextUrl, auth: session } = req
  const isLoggedIn = !!session
  const isAdmin = session?.user?.role === 'ADMIN'
  const isAdminRoute = nextUrl.pathname.startsWith('/admin')
  const isDashboardRoute = nextUrl.pathname.startsWith('/dashboard')
  const isAuthRoute = nextUrl.pathname === '/login' || nextUrl.pathname === '/register'

  if (isAuthRoute && isLoggedIn) {
    return NextResponse.redirect(new URL(isAdmin ? '/admin' : '/dashboard', nextUrl))
  }
  if ((isAdminRoute || isDashboardRoute) && !isLoggedIn) {
    return NextResponse.redirect(new URL('/login', nextUrl))
  }
  if (isAdminRoute && !isAdmin) {
    return NextResponse.redirect(new URL('/dashboard', nextUrl))
  }
  return NextResponse.next()
})

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
