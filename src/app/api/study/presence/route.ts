import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { StudyPresenceState } from '@/lib/study'
import { parseUUID } from '@/lib/api-validation'

type MatchRow = {
  id: string
  user1: string
  user2: string
  pool: 'A' | 'B'
}

const VALID_STATES: StudyPresenceState[] = ['focusing', 'break', 'available']

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json()) as {
    matchId?: string
    state?: StudyPresenceState
  }

  const matchId = parseUUID(body.matchId)
  const state = body.state

  if (!matchId) return NextResponse.json({ error: 'matchId must be a valid UUID' }, { status: 400 })
  if (!state || !VALID_STATES.includes(state)) {
    return NextResponse.json({ error: 'Invalid presence state' }, { status: 400 })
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

  const { error } = await supabase.from('study_session_presence').upsert(
    {
      match_id: matchId,
      user_id: user.id,
      presence_state: state,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'match_id,user_id' },
  )

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  const { data: presence } = await supabase
    .from('study_session_presence')
    .select('id, match_id, user_id, presence_state, updated_at')
    .eq('match_id', matchId)
    .order('updated_at', { ascending: false })

  return NextResponse.json({ presence: presence || [] }, { status: 200 })
}
