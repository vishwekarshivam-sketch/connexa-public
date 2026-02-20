import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options))
        },
      },
    }
  )

  // IMPORTANT: this refreshes the session cookie automatically
  const { data: { user } } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname
  const appRoutes = ['/discover', '/matches', '/chat', '/settings']
  const onboardingRoutes = ['/onboarding']
  const protectedRoutes = [...appRoutes, ...onboardingRoutes]
  const isProtected = protectedRoutes.some(r => pathname.startsWith(r))
  const isAppRoute = appRoutes.some(r => pathname.startsWith(r))
  const isOnboardingRoute = onboardingRoutes.some(r => pathname.startsWith(r))

  if (!user && isProtected) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (user) {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('onboarding_completed')
      .eq('id', user.id)
      .maybeSingle()

    let onboardingCompleted = Boolean(profile?.onboarding_completed)

    if (!profile && !profileError) {
      await supabase
        .from('profiles')
        .upsert({ id: user.id, is_visible: true }, { onConflict: 'id' })
      onboardingCompleted = false
    }

    if (pathname === '/login') {
      return NextResponse.redirect(
        new URL(onboardingCompleted ? '/discover' : '/onboarding/photos', request.url)
      )
    }

    if (!onboardingCompleted && isAppRoute) {
      return NextResponse.redirect(new URL('/onboarding/photos', request.url))
    }

    if (onboardingCompleted && isOnboardingRoute) {
      return NextResponse.redirect(new URL('/discover', request.url))
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
