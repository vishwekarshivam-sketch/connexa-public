import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import {
  discoverRouteForPool,
  inferPrimaryPoolFromLookingFor,
  isPoolComplete,
  nextRouteForProfile,
  nextStepForPool,
  normalizePool,
  onboardingEntryForPool,
  parseOnboardingQueryContext,
  targetPoolForOnboardingPath,
  withOnboardingContext,
  withLegacyCompletion,
} from '@/lib/pool-onboarding'

type OnboardingProfile = {
  onboarding_completed: boolean | null
  primary_pool: string | null
  pool_onboarding: unknown
  looking_for: string | null
  name: string | null
  photos: string[] | null
  year: string | null
  programme: string | null
  department: string | null
  hostel: string | null
  interests: string[] | null
  prompt_responses: unknown[] | null
  corridor_prefs: Record<string, unknown> | null
}

type ProfileErrorLike = {
  code?: string
  message?: string
} | null

function vercelCountryCode(request: NextRequest): string | null {
  const country = request.headers.get('x-vercel-ip-country')
  if (!country) return null
  const normalized = country.trim().toUpperCase()
  return normalized || null
}

function isMissingColumnError(error: ProfileErrorLike): boolean {
  if (!error) return false
  if (error.code === '42703') return true
  if (error.code === 'PGRST204') return true
  if (typeof error.message !== 'string') return false
  const message = error.message.toLowerCase()
  return (
    (message.includes('column') && message.includes('does not exist')) ||
    (message.includes('schema cache') && message.includes('column'))
  )
}

function normalizeOnboardingProfile(row: Record<string, unknown> | null): OnboardingProfile | null {
  if (!row) return null
  return {
    onboarding_completed: typeof row.onboarding_completed === 'boolean' ? row.onboarding_completed : null,
    primary_pool: typeof row.primary_pool === 'string' ? row.primary_pool : null,
    pool_onboarding: row.pool_onboarding ?? null,
    looking_for: typeof row.looking_for === 'string' ? row.looking_for : null,
    name: typeof row.name === 'string' ? row.name : null,
    photos: Array.isArray(row.photos) ? row.photos.filter((item): item is string => typeof item === 'string') : null,
    year: typeof row.year === 'string' ? row.year : null,
    programme: typeof row.programme === 'string' ? row.programme : null,
    department: typeof row.department === 'string' ? row.department : null,
    hostel: typeof row.hostel === 'string' ? row.hostel : null,
    interests: Array.isArray(row.interests) ? row.interests.filter((item): item is string => typeof item === 'string') : null,
    prompt_responses: Array.isArray(row.prompt_responses) ? row.prompt_responses : null,
    corridor_prefs: typeof row.corridor_prefs === 'object' && row.corridor_prefs !== null ? row.corridor_prefs as Record<string, unknown> : null,
  }
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const country = vercelCountryCode(request)

  // Vercel adds x-vercel-ip-country for geolocated requests in production.
  // When it is present, reject all non-India traffic before any auth/DB work.
  if (country && country !== 'IN') {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'Connexa is currently restricted to India.' },
        { status: 403 },
      )
    }

    return new NextResponse('Connexa is currently restricted to India.', {
      status: 403,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    })
  }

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

  const queryContext = parseOnboardingQueryContext({
    ctx: request.nextUrl.searchParams.get('ctx'),
    pool: request.nextUrl.searchParams.get('pool'),
  })
  const appRoutes = ['/discover', '/discover-b', '/matches', '/chat', '/settings', '/pulse', '/my-profile', '/lens', '/tea', '/contact']
  const onboardingRoutes = ['/onboarding']
  const protectedRoutes = [...appRoutes, ...onboardingRoutes]
  const isProtected = protectedRoutes.some(r => pathname.startsWith(r))
  const isAppRoute = appRoutes.some(r => pathname.startsWith(r))
  const isOnboardingRoute = onboardingRoutes.some(r => pathname.startsWith(r))

  if (!user && isProtected) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (user) {
    const primaryProfileQuery = await supabase
      .from('profiles')
      .select('onboarding_completed, primary_pool, pool_onboarding, looking_for, name, photos, year, programme, department, hostel, interests, prompt_responses, corridor_prefs')
      .eq('id', user.id)
      .maybeSingle()

    let profile = normalizeOnboardingProfile(primaryProfileQuery.data as Record<string, unknown> | null)
    let profileError: ProfileErrorLike = primaryProfileQuery.error

    if (isMissingColumnError(profileError)) {
      const fallbackProfileQuery = await supabase
        .from('profiles')
        .select('onboarding_completed, looking_for, name, photos, year, department, hostel, interests, prompt_responses')
        .eq('id', user.id)
        .maybeSingle()
      profile = normalizeOnboardingProfile(fallbackProfileQuery.data as Record<string, unknown> | null)
      profileError = fallbackProfileQuery.error
    }

    if (profileError) {
      console.error('middleware profiles select failed', profileError)
    }

    let onboardingCompleted = Boolean(profile?.onboarding_completed)
    const nextStep = nextRouteForProfile({
      primary_pool: profile?.primary_pool,
      looking_for: profile?.looking_for,
      onboarding_completed: profile?.onboarding_completed,
      pool_onboarding: profile?.pool_onboarding,
      photos: profile?.photos,
      year: profile?.year,
      department: profile?.department,
      hostel: profile?.hostel,
      interests: profile?.interests,
      prompt_responses: profile?.prompt_responses,
      corridor_prefs: profile?.corridor_prefs,
    })
    const normalizedState = withLegacyCompletion(profile?.pool_onboarding, profile?.onboarding_completed, profile?.looking_for)
    const primaryPool = normalizePool(profile?.primary_pool) || inferPrimaryPoolFromLookingFor(profile?.looking_for) || null
    const hasAnyPoolComplete = normalizedState.A.complete || normalizedState.B.complete || onboardingCompleted
    const onboardingTarget = targetPoolForOnboardingPath(pathname)
    const secondaryPool =
      queryContext.isSecondary
        ? queryContext.pool || (onboardingTarget === 'A' || onboardingTarget === 'B' ? onboardingTarget : null)
        : null
    const secondaryContext = {
      isSecondary: queryContext.isSecondary && Boolean(secondaryPool),
      pool: secondaryPool,
    } as const

    if (!profile && !profileError) {
      await supabase
        .from('profiles')
        .upsert({ id: user.id, is_visible: true }, { onConflict: 'id' })
      onboardingCompleted = false
    }

    if (pathname === '/login') {
      return NextResponse.redirect(new URL(nextStep, request.url))
    }

    if (!profileError && isAppRoute) {
      if (!hasAnyPoolComplete) {
        return NextResponse.redirect(new URL(nextStep, request.url))
      }

      if (pathname.startsWith('/discover-b') && !isPoolComplete(profile?.pool_onboarding, 'B', profile?.onboarding_completed, profile?.looking_for)) {
        return NextResponse.redirect(new URL(onboardingEntryForPool('B', true), request.url))
      }

      if (pathname.startsWith('/discover') && !pathname.startsWith('/discover-b')) {
        const prefersPoolB =
          primaryPool === 'B' ||
          (normalizedState.B.complete && !normalizedState.A.complete)

        if (prefersPoolB) {
          if (isPoolComplete(profile?.pool_onboarding, 'B', profile?.onboarding_completed, profile?.looking_for)) {
            return NextResponse.redirect(new URL('/discover-b', request.url))
          }
          return NextResponse.redirect(new URL(onboardingEntryForPool('B', true), request.url))
        }

        if (!isPoolComplete(profile?.pool_onboarding, 'A', profile?.onboarding_completed, profile?.looking_for)) {
          return NextResponse.redirect(new URL(onboardingEntryForPool('A', true), request.url))
        }
      }
    }

    if (!profileError && isOnboardingRoute) {
      if (secondaryContext.isSecondary && secondaryContext.pool) {
        if (!normalizedState.common.complete) {
          return NextResponse.redirect(new URL(nextStep, request.url))
        }

        const secondaryStep = nextStepForPool(
          profile?.pool_onboarding,
          secondaryContext.pool,
          profile?.onboarding_completed,
          profile?.looking_for,
        )
        const secondaryEntry = onboardingEntryForPool(secondaryContext.pool, true)
        const secondaryStepWithContext = withOnboardingContext(secondaryStep, secondaryContext)

        if (onboardingTarget === null || onboardingTarget === 'COMMON') {
          return NextResponse.redirect(new URL(secondaryEntry, request.url))
        }

        if (onboardingTarget !== secondaryContext.pool) {
          return NextResponse.redirect(new URL(secondaryEntry, request.url))
        }

        if (isPoolComplete(profile?.pool_onboarding, secondaryContext.pool, profile?.onboarding_completed, profile?.looking_for)) {
          const fallbackPool = primaryPool || secondaryContext.pool
          return NextResponse.redirect(new URL(discoverRouteForPool(fallbackPool), request.url))
        }

        if (!pathname.startsWith(secondaryStep)) {
          return NextResponse.redirect(new URL(secondaryStepWithContext, request.url))
        }

        return supabaseResponse
      }

      const nextStepIsOnboarding = nextStep.startsWith('/onboarding')
      if (!hasAnyPoolComplete) {
        if (!pathname.startsWith(nextStep)) {
          return NextResponse.redirect(new URL(nextStep, request.url))
        }
      } else {
        if (nextStepIsOnboarding) {
          if (!pathname.startsWith(nextStep)) {
            return NextResponse.redirect(new URL(nextStep, request.url))
          }
        } else if (onboardingTarget !== null) {
          return NextResponse.redirect(new URL(nextStep, request.url))
        }
      }

      if (onboardingCompleted && onboardingTarget === null) {
        return NextResponse.redirect(new URL(primaryPool ? discoverRouteForPool(primaryPool) : '/discover', request.url))
      }
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
