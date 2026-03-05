import { NextResponse } from 'next/server'
import { requireChatContext, requireChatMatchParticipant } from '@/lib/chat/server'

export async function POST(request: Request) {
  const auth = await requireChatContext()
  if (auth.error || !auth.context) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json().catch(() => null) as { matchId?: string } | null
  const matchCheck = await requireChatMatchParticipant(auth.context, body?.matchId)
  if (matchCheck.error === 'matchId must be a valid UUID') {
    return NextResponse.json({ error: matchCheck.error }, { status: 400 })
  }
  if (matchCheck.error === 'Match not found') {
    return NextResponse.json({ error: matchCheck.error }, { status: 404 })
  }
  if (matchCheck.error) {
    return NextResponse.json({ error: matchCheck.error }, { status: 403 })
  }

  const now = new Date().toISOString()
  const { error } = await auth.context.supabase
    .from('chat_live_presence')
    .upsert(
      {
        match_id: matchCheck.matchId,
        user_id: auth.context.userId,
        last_seen_at: now,
      },
      { onConflict: 'match_id,user_id' },
    )

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const cutoff = new Date(Date.now() - 35_000).toISOString()
  const { count } = await auth.context.supabase
    .from('chat_live_presence')
    .select('*', { count: 'exact', head: true })
    .eq('match_id', matchCheck.matchId)
    .gt('last_seen_at', cutoff)
    .neq('user_id', auth.context.userId)

  return NextResponse.json({ ok: true, activePeerCount: count || 0 }, { status: 200 })
}
