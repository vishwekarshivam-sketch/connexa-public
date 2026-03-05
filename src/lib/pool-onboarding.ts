export type Pool = 'A' | 'B'

type PoolSchemaErrorLike = {
  code?: string
  message?: string
  details?: string
  hint?: string
} | null | undefined

export type PoolOnboardingState = {
  common: {
    photos: boolean
    campus: boolean
    complete: boolean
  }
  A: {
    curriculars: boolean
    prompts: boolean
    complete: boolean
  }
  B: {
    prompts: boolean
    subjects: boolean
    cadence: boolean
    complete: boolean
  }
}

export type OnboardingQueryContext = {
  isSecondary: boolean
  pool: Pool | null
}

type RoutingProfile = {
  primary_pool?: string | null
  looking_for?: string | null
  onboarding_completed?: boolean | null
  pool_onboarding?: unknown
  photos?: unknown
  year?: string | null
  department?: string | null
  hostel?: string | null
  interests?: unknown
  clubs?: unknown
  prompt_responses?: unknown
  corridor_prefs?: unknown
  field_activity_type?: string | null
}

export const DEFAULT_POOL_ONBOARDING: PoolOnboardingState = {
  common: { photos: false, campus: false, complete: false },
  A: { curriculars: false, prompts: false, complete: false },
  B: { prompts: false, subjects: false, cadence: false, complete: false },
}

function asBool(value: unknown): boolean {
  return value === true
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return {}
  return value as Record<string, unknown>
}

function arrayCount(value: unknown): number {
  return Array.isArray(value) ? value.length : 0
}

function hasText(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0
}

function mergeLegacyFieldState(base: PoolOnboardingState, profile: RoutingProfile): PoolOnboardingState {
  const next: PoolOnboardingState = {
    common: { ...base.common },
    A: { ...base.A },
    B: { ...base.B },
  }

  const lookingForStudy = (profile.looking_for || '').toLowerCase().includes('study')
  const promptCount = arrayCount(profile.prompt_responses)
  const interestsCount = arrayCount(profile.interests)
  const clubsCount = arrayCount(profile.clubs)
  const corridorPrefs = asRecord(profile.corridor_prefs)
  const hasCadence =
    hasText(corridorPrefs.collab_mode) &&
    arrayCount(corridorPrefs.study_windows) > 0 &&
    arrayCount(corridorPrefs.study_spots) > 0

  if (!next.common.photos && arrayCount(profile.photos) > 0) {
    next.common.photos = true
  }
  if (!next.common.campus && hasText(profile.year) && hasText(profile.department) && hasText(profile.hostel)) {
    next.common.campus = true
  }

  if (!next.A.curriculars && (hasText(profile.field_activity_type) || clubsCount > 0 || interestsCount > 0)) {
    next.A.curriculars = true
  }
  if (!next.A.prompts && promptCount >= 3 && !lookingForStudy) {
    next.A.prompts = true
  }

  if (!next.B.prompts && promptCount >= 3 && lookingForStudy) {
    next.B.prompts = true
  }
  if (!next.B.subjects && interestsCount >= 1 && lookingForStudy) {
    next.B.subjects = true
  }
  if (!next.B.cadence && hasCadence && lookingForStudy) {
    next.B.cadence = true
  }

  next.common.complete = next.common.photos && next.common.campus
  next.A.complete = next.A.curriculars && next.A.prompts
  next.B.complete = next.B.prompts && next.B.subjects && next.B.cadence

  return next
}

export function poolDescription(pool: Pool): string {
  if (pool === 'A') return 'Orbit Field for dating and friendship signals.'
  return 'Corridor for study-partner matching and focused sessions.'
}

export function poolName(pool: Pool): string {
  return pool === 'A' ? 'Pool A' : 'Pool B'
}

export function discoverRouteForPool(pool: Pool): '/discover' | '/discover-b' {
  return pool === 'A' ? '/discover' : '/discover-b'
}

export function discoverSceneRouteForPool(pool: Pool): string {
  return `${discoverRouteForPool(pool)}?scene=ignite`
}

export function onboardingEntryForPool(pool: Pool, secondary = false): string {
  if (pool === 'A') {
    return secondary ? '/onboarding/curriculars?ctx=secondary&pool=A' : '/onboarding/curriculars'
  }
  return secondary ? '/onboarding/corridor/prompts?ctx=secondary&pool=B' : '/onboarding/corridor/prompts'
}

export function parseOnboardingQueryContext(params: { ctx?: string | null; pool?: string | null }): OnboardingQueryContext {
  const isSecondary = (params.ctx || '').toLowerCase() === 'secondary'
  const pool = normalizePool(params.pool)
  if (!isSecondary) return { isSecondary: false, pool: null }
  return { isSecondary: true, pool }
}

export function withOnboardingContext(pathname: string, context: OnboardingQueryContext): string {
  if (!context.isSecondary || !context.pool) return pathname
  const separator = pathname.includes('?') ? '&' : '?'
  return `${pathname}${separator}ctx=secondary&pool=${context.pool}`
}

type ResolveWritePoolInput = {
  primary_pool?: string | null
  looking_for?: string | null
  explicit_pool?: string | null
  local_pool?: string | null
  fallback_pool?: Pool
}

export function resolvePoolForWrite(input: ResolveWritePoolInput): Pool {
  const fallbackPool = input.fallback_pool || 'A'
  const existingPrimary = normalizePool(input.primary_pool)
  const inferred = inferPrimaryPoolFromLookingFor(input.looking_for)
  const explicit = normalizePool(input.explicit_pool)
  const localPool = normalizePool(input.local_pool)
  return existingPrimary || inferred || explicit || localPool || fallbackPool
}

export function inferPrimaryPoolFromLookingFor(lookingFor: string | null | undefined): Pool | null {
  const source = (lookingFor || '').toLowerCase()
  if (!source) return null
  if (source.includes('study')) return 'B'
  return 'A'
}

export function normalizePool(raw: string | null | undefined): Pool | null {
  if (!raw) return null
  const normalized = raw.toUpperCase()
  if (normalized === 'A' || normalized === 'B') return normalized
  return null
}

export function isPoolSchemaMissingError(error: PoolSchemaErrorLike): boolean {
  if (!error) return false
  if (error.code === '42703' || error.code === 'PGRST204') return true

  const message = typeof error.message === 'string' ? error.message.toLowerCase() : ''
  const details = typeof error.details === 'string' ? error.details.toLowerCase() : ''
  const hint = typeof error.hint === 'string' ? error.hint.toLowerCase() : ''
  const combined = `${message} ${details} ${hint}`

  return (
    (combined.includes('column') && combined.includes('does not exist')) ||
    (combined.includes('schema cache') && combined.includes('column'))
  )
}

export function omitPoolSchemaFields<T extends Record<string, unknown>>(payload: T): Omit<T, 'primary_pool' | 'pool_onboarding'> {
  const { primary_pool: _primary, pool_onboarding: _poolOnboarding, ...rest } = payload
  return rest
}

export function normalizePoolOnboardingState(raw: unknown): PoolOnboardingState {
  const root = asRecord(raw)
  const common = asRecord(root.common)
  const a = asRecord(root.A)
  const b = asRecord(root.B)

  return {
    common: {
      photos: asBool(common.photos),
      campus: asBool(common.campus),
      complete: asBool(common.complete),
    },
    A: {
      curriculars: asBool(a.curriculars),
      prompts: asBool(a.prompts),
      complete: asBool(a.complete),
    },
    B: {
      prompts: asBool(b.prompts),
      subjects: asBool(b.subjects),
      cadence: asBool(b.cadence),
      complete: asBool(b.complete),
    },
  }
}

export function withLegacyCompletion(
  stateInput: unknown,
  onboardingCompleted: boolean | null | undefined,
  lookingFor: string | null | undefined,
): PoolOnboardingState {
  const state = normalizePoolOnboardingState(stateInput)
  const result: PoolOnboardingState = {
    common: { ...state.common },
    A: { ...state.A },
    B: { ...state.B },
  }

  if (!result.common.complete && result.common.photos && result.common.campus) {
    result.common.complete = true
  }
  if (!result.A.complete && result.A.curriculars && result.A.prompts) {
    result.A.complete = true
  }
  if (!result.B.complete && result.B.prompts && result.B.subjects && result.B.cadence) {
    result.B.complete = true
  }

  const hasAnyPoolComplete = result.A.complete || result.B.complete
  if (hasAnyPoolComplete || !onboardingCompleted) return result

  const inferred = inferPrimaryPoolFromLookingFor(lookingFor)
  if (inferred === 'B') {
    result.B.complete = true
    result.B.prompts = true
    result.B.subjects = true
    result.B.cadence = true
  } else {
    result.A.complete = true
    result.A.curriculars = true
    result.A.prompts = true
  }

  return result
}

export function markPoolOnboardingStep(
  raw: unknown,
  step:
    | 'common.photos'
    | 'common.campus'
    | 'A.curriculars'
    | 'A.prompts'
    | 'B.prompts'
    | 'B.subjects'
    | 'B.cadence',
): PoolOnboardingState {
  const state = normalizePoolOnboardingState(raw)
  const next: PoolOnboardingState = {
    common: { ...state.common },
    A: { ...state.A },
    B: { ...state.B },
  }

  if (step === 'common.photos') next.common.photos = true
  if (step === 'common.campus') next.common.campus = true
  if (step === 'A.curriculars') next.A.curriculars = true
  if (step === 'A.prompts') next.A.prompts = true
  if (step === 'B.prompts') next.B.prompts = true
  if (step === 'B.subjects') next.B.subjects = true
  if (step === 'B.cadence') next.B.cadence = true

  next.common.complete = next.common.photos && next.common.campus
  next.A.complete = next.A.curriculars && next.A.prompts
  next.B.complete = next.B.prompts && next.B.subjects && next.B.cadence

  return next
}

export function isPoolComplete(stateRaw: unknown, pool: Pool, onboardingCompleted?: boolean | null, lookingFor?: string | null): boolean {
  const state = withLegacyCompletion(stateRaw, onboardingCompleted, lookingFor)
  return pool === 'A' ? state.A.complete : state.B.complete
}

export function isEligibleForCrossPoolDiscover(
  stateRaw: unknown,
  onboardingCompleted?: boolean | null,
  lookingFor?: string | null,
): boolean {
  const state = withLegacyCompletion(stateRaw, onboardingCompleted, lookingFor)
  return state.A.complete && state.B.complete
}

export function targetPoolForOnboardingPath(pathname: string): Pool | 'COMMON' | null {
  if (pathname.startsWith('/onboarding/pool')) return 'COMMON'
  if (pathname.startsWith('/onboarding/photos')) return 'COMMON'
  if (pathname.startsWith('/onboarding/campus')) return 'COMMON'
  if (pathname.startsWith('/onboarding/details')) return 'COMMON'

  if (pathname.startsWith('/onboarding/curriculars')) return 'A'
  if (pathname.startsWith('/onboarding/prompts')) return 'A'

  if (pathname.startsWith('/onboarding/corridor/prompts')) return 'B'
  if (pathname.startsWith('/onboarding/corridor/frequency')) return 'B'
  if (pathname.startsWith('/onboarding/corridor/subjects')) return 'B'
  if (pathname.startsWith('/onboarding/corridor/cadence')) return 'B'

  return null
}

function nextPrimaryStep(state: PoolOnboardingState, primaryPool: Pool): string {
  if (!state.common.complete) {
    return state.common.photos ? '/onboarding/campus' : '/onboarding/photos'
  }

  if (primaryPool === 'A') {
    if (!state.A.curriculars) return '/onboarding/curriculars'
    if (!state.A.prompts) return '/onboarding/prompts'
    return '/discover'
  }

  if (!state.B.prompts) return '/onboarding/corridor/prompts'
  if (!state.B.subjects) return '/onboarding/corridor/subjects'
  if (!state.B.cadence) return '/onboarding/corridor/cadence'
  return '/discover-b'
}

export function nextStepForPool(stateRaw: unknown, pool: Pool, onboardingCompleted?: boolean | null, lookingFor?: string | null): string {
  const state = withLegacyCompletion(stateRaw, onboardingCompleted, lookingFor)
  if (pool === 'A') {
    if (!state.A.curriculars) return '/onboarding/curriculars'
    if (!state.A.prompts) return '/onboarding/prompts'
    return '/discover'
  }

  if (!state.B.prompts) return '/onboarding/corridor/prompts'
  if (!state.B.subjects) return '/onboarding/corridor/subjects'
  if (!state.B.cadence) return '/onboarding/corridor/cadence'
  return '/discover-b'
}

export function nextRouteForProfile(profile: RoutingProfile): string {
  const state = mergeLegacyFieldState(
    withLegacyCompletion(profile.pool_onboarding, profile.onboarding_completed, profile.looking_for),
    profile,
  )
  const primaryPool =
    normalizePool(profile.primary_pool) ||
    inferPrimaryPoolFromLookingFor(profile.looking_for) ||
    null

  if (!primaryPool) return '/onboarding/pool'
  return nextPrimaryStep(state, primaryPool)
}
