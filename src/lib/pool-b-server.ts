import { NextResponse } from 'next/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { isPoolBV2EnabledForUser } from '@/lib/feature-flags'
import { log, SEC, newCorrelationId } from '@/lib/logger'
export { parseUUID, isValidUUID, isValidHttpUrl } from '@/lib/api-validation'
import {
  clampPoolMembers,
  clampStudyMinutes,
  hasCompletedCharter,
  isStreakAtRisk,
  normalizePresenceState,
  normalizeRole,
  normalizeSessionStatus,
  normalizePoolState,
  transitionPoolStateFromMembers,
  type PoolBundle,
  type PoolMember,
  type PoolSession,
  type PoolSessionParticipant,
  type PoolSessionPresence,
  type StudyPool,
} from '@/lib/pool-b'

export type PoolApiContext = {
  supabase: SupabaseClient
  userId: string
  correlationId: string
}

/**
 * Maps a raw Supabase/PostgreSQL error to a safe, non-leaking message.
 * Never expose internal constraint names, table names, or stack traces to clients.
 */
export function safeDbError(error: { code?: string; message?: string } | null | undefined, fallback = 'Request failed'): string {
  if (!error) return fallback
  // Map known Postgres error codes to user-safe messages
  const code = String(error.code || '')
  if (code === '23505') return 'This record already exists.'
  if (code === '23503') return 'Referenced record not found.'
  if (code === '23514') return 'Invalid value for this field.'
  if (code === '42501') return 'Permission denied.'
  if (code.startsWith('28')) return 'Authentication error.'
  if (code.startsWith('53')) return 'Server resource limit reached.'
  return fallback
}

export async function requirePoolBContext(): Promise<PoolApiContext | NextResponse> {
  const cid = newCorrelationId()
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  let supabase = await createClient()
  const headerStore = await headers()
  const authorization = headerStore.get('authorization') || ''
  const bearerToken = authorization.toLowerCase().startsWith('bearer ')
    ? authorization.slice(7).trim()
    : ''

  // For API smoke and non-browser clients, prefer explicit bearer-token auth path.
  // Server-cookie auth remains the default for browser-originating requests.
  if (bearerToken) {
    supabase = createSupabaseClient(
      supabaseUrl!,
      anonKey!,
      {
        global: {
          headers: {
            Authorization: `Bearer ${bearerToken}`,
          },
        },
      },
    )
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user?.id) {
    log.security(SEC.AUTH_FAILED, { cid, reason: 'no_session' })
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!isPoolBV2EnabledForUser(user.id)) {
    log.security(SEC.AUTH_FAILED, { cid, userId: user.id, reason: 'feature_disabled' })
    return NextResponse.json({ error: 'Pool B V2 is disabled' }, { status: 404 })
  }

  // Use service-role client for data-path operations after auth is validated.
  // This keeps Pool-B routes stable even if RLS policies drift across environments.
  if (serviceRoleKey && supabaseUrl) {
    supabase = createSupabaseClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }

  return { supabase, userId: user.id, correlationId: cid }
}

export async function getPoolById(supabase: SupabaseClient, poolId: string): Promise<StudyPool | null> {
  const { data } = await supabase
    .from('study_pools')
    .select('*')
    .eq('id', poolId)
    .maybeSingle<StudyPool>()

  return data || null
}

export async function getPoolMembers(supabase: SupabaseClient, poolId: string): Promise<PoolMember[]> {
  const { data } = await supabase
    .from('pool_members')
    .select('*')
    .eq('pool_id', poolId)
    .eq('status', 'active')
    .order('joined_at', { ascending: true })

  return (data || []) as PoolMember[]
}

export async function getCurrentPoolSession(supabase: SupabaseClient, poolId: string): Promise<PoolSession | null> {
  const { data } = await supabase
    .from('pool_sessions')
    .select('*')
    .eq('pool_id', poolId)
    .in('status', ['proposed', 'active'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle<PoolSession>()

  return data || null
}

export async function getSessionPresence(supabase: SupabaseClient, sessionId: string): Promise<PoolSessionPresence[]> {
  const { data } = await supabase
    .from('pool_session_presence')
    .select('*')
    .eq('pool_session_id', sessionId)
    .order('updated_at', { ascending: false })

  return (data || []) as PoolSessionPresence[]
}

export async function getSessionParticipants(supabase: SupabaseClient, sessionId: string): Promise<PoolSessionParticipant[]> {
  const { data } = await supabase
    .from('pool_session_participants')
    .select('*')
    .eq('session_id', sessionId)
    .order('updated_at', { ascending: false })

  return (data || []) as PoolSessionParticipant[]
}

export async function ensurePoolMembership(
  supabase: SupabaseClient,
  poolId: string,
  userId: string,
  cid?: string,
): Promise<{ member: PoolMember | null; response: NextResponse | null }> {
  const { data: member } = await supabase
    .from('pool_members')
    .select('*')
    .eq('pool_id', poolId)
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle<PoolMember>()

  if (!member) {
    if (cid) log.security(SEC.FORBIDDEN, { cid, poolId, userId, reason: 'not_pool_member' })
    return {
      member: null,
      response: NextResponse.json({ error: 'Pool member access required' }, { status: 403 }),
    }
  }

  return { member, response: null }
}

export async function buildPoolBundle(supabase: SupabaseClient, poolId: string): Promise<PoolBundle | null> {
  const pool = await getPoolById(supabase, poolId)
  if (!pool) return null

  const [members, currentSession] = await Promise.all([
    getPoolMembers(supabase, poolId),
    getCurrentPoolSession(supabase, poolId),
  ])

  const [presence, participants] = currentSession
    ? await Promise.all([
      getSessionPresence(supabase, currentSession.id),
      getSessionParticipants(supabase, currentSession.id),
    ])
    : [[], []]

  const streak = {
    count: Number(pool.streak_count || 0),
    state: pool.streak_state,
    atRisk: isStreakAtRisk(pool.streak_last_activity_date),
  }

  return {
    pool,
    members,
    currentSession,
    participants,
    presence,
    streak,
  }
}

export async function refreshPoolStateByMembership(supabase: SupabaseClient, pool: StudyPool): Promise<void> {
  const members = await getPoolMembers(supabase, pool.id)
  const nextState = transitionPoolStateFromMembers(pool.state, members.length)

  if (nextState !== pool.state) {
    await supabase
      .from('study_pools')
      .update({ state: nextState })
      .eq('id', pool.id)
  }
}

export function parsePoolCreateInput(body: unknown): {
  name: string
  maxMembers: number
} {
  const raw = (body || {}) as { name?: string; maxMembers?: number }
  return {
    name: String(raw.name || '').trim().slice(0, 72),
    maxMembers: clampPoolMembers(raw.maxMembers),
  }
}

export function parseRoleAssignInput(body: unknown): { targetUserId: string | null; role: NonNullable<ReturnType<typeof normalizeRole>> | null } {
  const raw = (body || {}) as { userId?: string; role?: string }
  const uuid_re = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  const rawId = String(raw.userId || '').trim()
  return {
    targetUserId: uuid_re.test(rawId) ? rawId : null,
    role: normalizeRole(raw.role),
  }
}

export function parseCharterInput(body: unknown): {
  answers: Record<string, string>
  complete: boolean
} {
  const raw = (body || {}) as { answers?: Record<string, unknown> }
  const answerRaw = raw.answers || {}
  const answers: Record<string, string> = {
    q1: String(answerRaw.q1 || '').trim().slice(0, 200),
    q2: String(answerRaw.q2 || '').trim().slice(0, 200),
    q3: String(answerRaw.q3 || '').trim().slice(0, 200),
  }

  return {
    answers,
    complete: hasCompletedCharter(answers),
  }
}

export function parseSessionCreateInput(body: unknown): {
  poolId: string | null
  topic: string
  minutes: number
  declaration: string | null
} {
  const raw = (body || {}) as { poolId?: string; topic?: string; minutes?: number; declaration?: string }
  const declaration = String(raw.declaration || '').trim().slice(0, 280)
  const uuid_re = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  const rawPoolId = String(raw.poolId || '').trim()

  return {
    poolId: uuid_re.test(rawPoolId) ? rawPoolId : null,
    topic: String(raw.topic || '').trim().slice(0, 120),
    minutes: clampStudyMinutes(raw.minutes, 50),
    declaration: declaration.length > 0 ? declaration : null,
  }
}

export function parseSessionActionInput(body: unknown): {
  action: string
  reflection: string | null
  reason: string | null
  minutes: number
  state: ReturnType<typeof normalizeSessionStatus>
} {
  const raw = (body || {}) as { action?: string; reflection?: string; reason?: string; status?: string; minutes?: number }
  const reflection = String(raw.reflection || '').trim().slice(0, 320)
  const reason = String(raw.reason || '').trim().slice(0, 120)

  return {
    action: String(raw.action || '').trim(),
    reflection: reflection.length > 0 ? reflection : null,
    reason: reason.length > 0 ? reason : null,
    minutes: clampStudyMinutes(raw.minutes, 25),
    state: normalizeSessionStatus(raw.status),
  }
}

export function parsePresenceInput(body: unknown): ReturnType<typeof normalizePresenceState> {
  const raw = (body || {}) as { state?: string }
  return normalizePresenceState(raw.state)
}

export function parsePoolLifecycleTarget(body: unknown): ReturnType<typeof normalizePoolState> {
  const raw = (body || {}) as { state?: string }
  return normalizePoolState(raw.state)
}
