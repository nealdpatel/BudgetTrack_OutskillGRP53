import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'

export async function proxy(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })
  const isLoggedIn = !!token
  const pathname = req.nextUrl.pathname

  const isAuthPage = pathname === '/login'
  const isApiAuth = pathname.startsWith('/api/auth')
  const isApiCategories = pathname === '/api/categories'
  const isPublic = isAuthPage || isApiAuth || isApiCategories

  if (!isLoggedIn && !isPublic) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  if (isLoggedIn && isAuthPage) {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|onboarding).*)'],
}
