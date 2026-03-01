import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { computeReliabilityScore } from '@/lib/study'
import { parseUUID } from '@/lib/api-validation'

type MatchRow = {
  id: string
  user1: string
  user2: string
  pool: 'A' | 'B'
}

type StudySessionRow = {
  id: string
  match_id: string
  proposed_by: string
  accepted_by: string | null
  topic: string
  planned_minutes: number
  status: 'proposed' | 'active' | 'closed' | 'declined' | 'expired'
  started_at: string | null
  auto_close_at: string | null
  close_summary: Record<string, unknown> | null
  closed_reason: string | null
  extend_requested_by: string | null
  extend_requested_at: string | null
  extend_minutes: number | null
  scratchpad: string
  last_activity_at: string | null
  drift_nudge_at: string | null
  created_at: string
  updated_at: string
}

type CheckpointRow = {
  id: number
  session_id: string
  user_id: string
  checkpoint_at: string
  checkpoint_slot: number
  state: 'on_track' | 'stuck' | 'break'
  note: string | null
}

type PresenceRow = {
  id: number
  match_id: string
  user_id: string
  presence_state: 'focusing' | 'break' | 'available'
  updated_at: string
}

type SessionAction =
  | 'propose_start'
  | 'accept_start'
  | 'decline_start'
  | 'request_extend'
  | 'confirm_extend'
  | 'close'
  | 'update_scratchpad'
  | 'heartbeat'
  | 'drift_nudge'
  | 'sync'

const VALID_SESSION_ACTIONS: SessionAction[] = [
  'propose_start', 'accept_start', 'decline_start',
  'request_extend', 'confirm_extend', 'close',
  'update_scratchpad', 'heartbeat', 'drift_nudge', 'sync',
]

function parseMinutes(value: unknown, fallback = 50): number {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.max(15, Math.min(180, Math.round(n)))
}

async function getUserId() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return { supabase, userId: user?.id || null }
}

async function requirePoolBMatch(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, matchId: string) {
  const { data: match } = await supabase
    .from('matches')
    .select('id, user1, user2, pool')
    .eq('id', matchId)
    .maybeSingle<MatchRow>()

  if (!match) return { error: NextResponse.json({ error: 'Match not found' }, { status: 404 }), match: null }
  if (match.pool !== 'B') return { error: NextResponse.json({ error: 'Study sessions are Pool B only' }, { status: 400 }), match: null }
  if (match.user1 !== userId && match.user2 !== userId) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }), match: null }
  }

  return { error: null, match }
}

async function getLatestSession(supabase: Awaited<ReturnType<typeof createClient>>, matchId: string) {
  const { data: session } = await supabase
    .from('study_pool_sessions')
    .select('*')
    .eq('match_id', matchId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle<StudySessionRow>()

  return session || null
}

async function updateReliabilitySelf(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  delta: { started?: number; completed?: number; noShow?: number },
) {
  const { data: existing } = await supabase
    .from('study_reliability')
    .select('user_id, started_sessions, completed_sessions, no_show_sessions')
    .eq('user_id', userId)
    .maybeSingle<{
      user_id: string
      started_sessions: number
      completed_sessions: number
      no_show_sessions: number
    }>()

  const started = Math.max(0, (existing?.started_sessions || 0) + (delta.started || 0))
  const completed = Math.max(0, (existing?.completed_sessions || 0) + (delta.completed || 0))
  const noShow = Math.max(0, (existing?.no_show_sessions || 0) + (delta.noShow || 0))

  await supabase.from('study_reliability').upsert(
    {
      user_id: userId,
      started_sessions: started,
      completed_sessions: completed,
      no_show_sessions: noShow,
      score: computeReliabilityScore(started, completed, noShow),
    },
    { onConflict: 'user_id' },
  )
}

async function closeSessionNow(
  supabase: Awaited<ReturnType<typeof createClient>>,
  session: StudySessionRow,
  reason: string,
) {
  const { count: checkpointCount } = await supabase
    .from('study_session_checkpoints')
    .select('*', { count: 'exact', head: true })
    .eq('session_id', session.id)

  const now = new Date()
  const startedAtMs = session.started_at ? new Date(session.started_at).getTime() : now.getTime()
  const minutesFocused = Math.max(0, Math.round((now.getTime() - startedAtMs) / (60 * 1000)))

  await supabase
    .from('study_pool_sessions')
    .update({
      status: reason === 'declined' ? 'declined' : reason === 'expired' ? 'expired' : 'closed',
      closed_reason: reason,
      close_summary: {
        minutes_focused: minutesFocused,
        checkpoint_count: checkpointCount || 0,
        closed_at: now.toISOString(),
      },
      extend_requested_by: null,
      extend_requested_at: null,
      extend_minutes: null,
    })
    .eq('id', session.id)
}

async function getSessionBundle(
  supabase: Awaited<ReturnType<typeof createClient>>,
  matchId: string,
  userId: string,
) {
  let session = await getLatestSession(supabase, matchId)

  if (session?.status === 'proposed') {
    const ageMs = Date.now() - new Date(session.created_at).getTime()
    if (ageMs > 15 * 60 * 1000) {
      await closeSessionNow(supabase, session, 'expired')
      if (session.proposed_by === userId) {
        await updateReliabilitySelf(supabase, userId, { noShow: 1 })
      }
      session = await getLatestSession(supabase, matchId)
    }
  }

  if (session?.status === 'active' && session.auto_close_at) {
    if (new Date(session.auto_close_at).getTime() <= Date.now()) {
      await closeSessionNow(supabase, session, 'auto_timeout')
      await updateReliabilitySelf(supabase, userId, { noShow: 1 })
      session = await getLatestSession(supabase, matchId)
    }
  }

  if (!session) return { session: null, checkpoints: [] as CheckpointRow[], presence: [] as PresenceRow[] }

  const [{ data: checkpoints }, { data: presence }] = await Promise.all([
    supabase
      .from('study_session_checkpoints')
      .select('id, session_id, user_id, checkpoint_at, checkpoint_slot, state, note')
      .eq('session_id', session.id)
      .order('checkpoint_at', { ascending: false })
      .limit(30),
    supabase
      .from('study_session_presence')
      .select('id, match_id, user_id, presence_state, updated_at')
      .eq('match_id', matchId)
      .order('updated_at', { ascending: false }),
  ])

  return {
    session,
    checkpoints: (checkpoints || []) as CheckpointRow[],
    presence: (presence || []) as PresenceRow[],
  }
}

export async function GET(request: Request) {
  const { supabase, userId } = await getUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const url = new URL(request.url)
  const matchId = parseUUID(url.searchParams.get('matchId'))
  if (!matchId) return NextResponse.json({ error: 'matchId must be a valid UUID' }, { status: 400 })

  const matchCheck = await requirePoolBMatch(supabase, userId, matchId)
  if (matchCheck.error) return matchCheck.error

  const bundle = await getSessionBundle(supabase, matchId, userId)
  return NextResponse.json(bundle, { status: 200 })
}

export async function POST(request: Request) {
  const { supabase, userId } = await getUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json()) as {
    action?: SessionAction
    matchId?: string
    sessionId?: string
    topic?: string
    minutes?: number
    reason?: string
    scratchpad?: string
  }

  const action = body.action
  if (!action || !VALID_SESSION_ACTIONS.includes(action as SessionAction)) {
    return NextResponse.json({ error: 'Invalid or missing action' }, { status: 400 })
  }

  let matchId = parseUUID(body.matchId) || ''
  let session: StudySessionRow | null = null

  if (body.sessionId) {
    const sessionId = parseUUID(body.sessionId)
    if (!sessionId) return NextResponse.json({ error: 'sessionId must be a valid UUID' }, { status: 400 })
    const { data: found } = await supabase
      .from('study_pool_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle<StudySessionRow>()
    session = found || null
    if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    matchId = session.match_id
  }

  if (!matchId) return NextResponse.json({ error: 'matchId must be a valid UUID' }, { status: 400 })

  const matchCheck = await requirePoolBMatch(supabase, userId, matchId)
  if (matchCheck.error) return matchCheck.error

  if (action === 'propose_start') {
    const topic = String(body.topic || '').trim()
    if (topic.length < 3) return NextResponse.json({ error: 'Topic is required' }, { status: 400 })

    const openSession = await supabase
      .from('study_pool_sessions')
      .select('id')
      .eq('match_id', matchId)
      .in('status', ['proposed', 'active'])
      .limit(1)
      .maybeSingle()

    if (openSession.data?.id) {
      const bundle = await getSessionBundle(supabase, matchId, userId)
      return NextResponse.json({ error: 'Open session already exists', ...bundle }, { status: 409 })
    }

    const minutes = parseMinutes(body.minutes, 50)
    const { error } = await supabase.from('study_pool_sessions').insert({
      match_id: matchId,
      proposed_by: userId,
      topic: topic.slice(0, 120),
      planned_minutes: minutes,
      status: 'proposed',
      last_activity_at: new Date().toISOString(),
    })

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  } else if (action === 'accept_start') {
    if (!session) return NextResponse.json({ error: 'sessionId is required' }, { status: 400 })
    if (session.status !== 'proposed') return NextResponse.json({ error: 'Session is not pending acceptance' }, { status: 400 })

    const now = Date.now()
    const autoCloseAt = new Date(now + session.planned_minutes * 60 * 1000).toISOString()
    const { error } = await supabase
      .from('study_pool_sessions')
      .update({
        status: 'active',
        accepted_by: userId,
        started_at: new Date(now).toISOString(),
        auto_close_at: autoCloseAt,
        last_activity_at: new Date(now).toISOString(),
      })
      .eq('id', session.id)
      .eq('status', 'proposed')

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    await updateReliabilitySelf(supabase, userId, { started: 1 })
  } else if (action === 'decline_start') {
    if (!session) return NextResponse.json({ error: 'sessionId is required' }, { status: 400 })
    if (session.status !== 'proposed') return NextResponse.json({ error: 'Session is not pending acceptance' }, { status: 400 })

    const { error } = await supabase
      .from('study_pool_sessions')
      .update({ status: 'declined', closed_reason: 'declined' })
      .eq('id', session.id)
      .eq('status', 'proposed')

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  } else if (action === 'request_extend') {
    if (!session) return NextResponse.json({ error: 'sessionId is required' }, { status: 400 })
    if (session.status !== 'active') return NextResponse.json({ error: 'Session must be active' }, { status: 400 })
    if (session.extend_requested_by) return NextResponse.json({ error: 'Extension already requested' }, { status: 409 })

    const extendMinutes = Math.max(15, Math.min(90, Math.round(Number(body.minutes) || 25)))
    const { error } = await supabase
      .from('study_pool_sessions')
      .update({
        extend_requested_by: userId,
        extend_requested_at: new Date().toISOString(),
        extend_minutes: extendMinutes,
      })
      .eq('id', session.id)
      .eq('status', 'active')

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  } else if (action === 'confirm_extend') {
    if (!session) return NextResponse.json({ error: 'sessionId is required' }, { status: 400 })
    if (session.status !== 'active') return NextResponse.json({ error: 'Session must be active' }, { status: 400 })
    if (!session.extend_requested_by || !session.extend_minutes) {
      return NextResponse.json({ error: 'No extension request found' }, { status: 400 })
    }
    if (session.extend_requested_by === userId) {
      return NextResponse.json({ error: 'Waiting for partner confirmation' }, { status: 400 })
    }

    const base = session.auto_close_at ? new Date(session.auto_close_at).getTime() : Date.now()
    const nextCloseAt = new Date(base + session.extend_minutes * 60 * 1000).toISOString()

    const { error } = await supabase
      .from('study_pool_sessions')
      .update({
        auto_close_at: nextCloseAt,
        extend_requested_by: null,
        extend_requested_at: null,
        extend_minutes: null,
      })
      .eq('id', session.id)
      .eq('status', 'active')

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  } else if (action === 'close') {
    if (!session) return NextResponse.json({ error: 'sessionId is required' }, { status: 400 })
    if (!['proposed', 'active'].includes(session.status)) {
      return NextResponse.json({ error: 'Session is already closed' }, { status: 400 })
    }

    const closeReason = String(body.reason || '').trim().slice(0, 80) || 'manual_close'
    await closeSessionNow(supabase, session, closeReason)
    await updateReliabilitySelf(supabase, userId, { completed: 1 })
  } else if (action === 'update_scratchpad') {
    if (!session) return NextResponse.json({ error: 'sessionId is required' }, { status: 400 })
    const scratchpad = String(body.scratchpad || '').slice(0, 500)
    const { error } = await supabase
      .from('study_pool_sessions')
      .update({ scratchpad, last_activity_at: new Date().toISOString() })
      .eq('id', session.id)
      .in('status', ['proposed', 'active'])

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  } else if (action === 'heartbeat') {
    if (!session) return NextResponse.json({ error: 'sessionId is required' }, { status: 400 })
    const { error } = await supabase
      .from('study_pool_sessions')
      .update({ last_activity_at: new Date().toISOString() })
      .eq('id', session.id)
      .eq('status', 'active')

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  } else if (action === 'drift_nudge') {
    if (!session) return NextResponse.json({ error: 'sessionId is required' }, { status: 400 })
    if (session.status !== 'active') return NextResponse.json({ error: 'Session is not active' }, { status: 400 })
    if (!session.drift_nudge_at) {
      const { error } = await supabase
        .from('study_pool_sessions')
        .update({ drift_nudge_at: new Date().toISOString() })
        .eq('id', session.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    }
  } else if (action !== 'sync') {
    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 })
  }

  const bundle = await getSessionBundle(supabase, matchId, userId)
  return NextResponse.json(bundle, { status: 200 })
}
