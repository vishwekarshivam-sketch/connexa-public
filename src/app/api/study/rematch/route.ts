import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { parseUUID, parseScheduledFor } from '@/lib/api-validation'

type SessionRow = {
  id: string
  match_id: string
  status: 'proposed' | 'active' | 'closed' | 'declined' | 'expired'
  topic: string
}

type MatchRow = {
  id: string
  user1: string
  user2: string
  pool: 'A' | 'B'
}

function defaultRematchTime() {
  const now = new Date()
  const next = new Date(now)
  next.setDate(next.getDate() + 1)
  next.setHours(now.getHours(), 0, 0, 0)
  return next.toISOString()
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json()) as {
    sessionId?: string
    matchId?: string
    scheduledFor?: string
  }

  const matchIdRaw = parseUUID(body.matchId)
  const sessionIdRaw = parseUUID(body.sessionId)
  let matchId = matchIdRaw || ''

  if (!matchIdRaw && !sessionIdRaw) {
    return NextResponse.json({ error: 'A valid sessionId or matchId UUID is required' }, { status: 400 })
  }

  let session: SessionRow | null = null
  if (sessionIdRaw) {
    const { data } = await supabase
      .from('study_pool_sessions')
      .select('id, match_id, status, topic')
      .eq('id', sessionIdRaw)
      .maybeSingle<SessionRow>()
    session = data || null
    if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    matchId = session.match_id
  }

  const { data: match } = await supabase
    .from('matches')
    .select('id, user1, user2, pool')
    .eq('id', matchId)
    .maybeSingle<MatchRow>()

  if (!match || match.pool !== 'B') return NextResponse.json({ error: 'Invalid match' }, { status: 400 })
  if (match.user1 !== user.id && match.user2 !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const requestedAt = body.scheduledFor
    ? parseScheduledFor(body.scheduledFor)
    : new Date(defaultRematchTime())

  if (!requestedAt) {
    return NextResponse.json({ error: 'scheduledFor must be a valid future date within 30 days' }, { status: 400 })
  }

  const { data: existingPending } = await supabase
    .from('study_rematch_requests')
    .select('id, match_id, session_id, requested_by, scheduled_for, status, created_at')
    .eq('match_id', match.id)
    .eq('status', 'pending')
    .gte('scheduled_for', new Date(Date.now() - 5 * 60 * 1000).toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (existingPending) {
    return NextResponse.json({ rematch: existingPending }, { status: 200 })
  }

  const { data: rematch, error } = await supabase
    .from('study_rematch_requests')
    .insert({
      session_id: session?.id || null,
      match_id: match.id,
      requested_by: user.id,
      scheduled_for: requestedAt.toISOString(),
      status: 'pending',
    })
    .select('id, match_id, session_id, requested_by, scheduled_for, status, created_at')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  return NextResponse.json({ rematch }, { status: 200 })
}
