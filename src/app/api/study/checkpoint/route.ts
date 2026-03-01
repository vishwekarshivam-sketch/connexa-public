import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { studyCheckpointSlot, type StudyCheckpointState } from '@/lib/study'
import { parseUUID } from '@/lib/api-validation'

type SessionRow = {
  id: string
  match_id: string
  status: 'proposed' | 'active' | 'closed' | 'declined' | 'expired'
  started_at: string | null
}

type MatchRow = {
  id: string
  user1: string
  user2: string
  pool: 'A' | 'B'
}

const VALID_STATES: StudyCheckpointState[] = ['on_track', 'stuck', 'break']

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json()) as {
    sessionId?: string
    state?: StudyCheckpointState
    note?: string
  }

  const sessionId = parseUUID(body.sessionId)
  const state = body.state
  if (!sessionId) return NextResponse.json({ error: 'sessionId must be a valid UUID' }, { status: 400 })
  if (!state || !VALID_STATES.includes(state)) {
    return NextResponse.json({ error: 'Invalid checkpoint state' }, { status: 400 })
  }

  const { data: session } = await supabase
    .from('study_pool_sessions')
    .select('id, match_id, status, started_at')
    .eq('id', sessionId)
    .maybeSingle<SessionRow>()

  if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 })
  if (session.status !== 'active') return NextResponse.json({ error: 'Session must be active' }, { status: 400 })

  const { data: match } = await supabase
    .from('matches')
    .select('id, user1, user2, pool')
    .eq('id', session.match_id)
    .maybeSingle<MatchRow>()

  if (!match || match.pool !== 'B') return NextResponse.json({ error: 'Invalid match context' }, { status: 400 })
  if (match.user1 !== user.id && match.user2 !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const slot = studyCheckpointSlot(session.started_at, 25)
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 240) : null

  const { error } = await supabase.from('study_session_checkpoints').upsert(
    {
      session_id: sessionId,
      user_id: user.id,
      checkpoint_slot: slot,
      state,
      note,
      checkpoint_at: new Date().toISOString(),
    },
    { onConflict: 'session_id,user_id,checkpoint_slot' },
  )

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  await supabase
    .from('study_pool_sessions')
    .update({ last_activity_at: new Date().toISOString() })
    .eq('id', sessionId)

  const { data: checkpoints } = await supabase
    .from('study_session_checkpoints')
    .select('id, session_id, user_id, checkpoint_at, checkpoint_slot, state, note')
    .eq('session_id', sessionId)
    .order('checkpoint_at', { ascending: false })
    .limit(30)

  return NextResponse.json({ checkpoints: checkpoints || [] }, { status: 200 })
}
