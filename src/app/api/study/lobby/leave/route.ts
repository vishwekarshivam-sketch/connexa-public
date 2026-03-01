import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { parseUUID } from '@/lib/api-validation'

type MembershipRow = {
  id: number
  lobby_id: string
  user_id: string
  state: 'queued' | 'active' | 'left'
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json()) as {
    lobbyId?: string
  }

  const lobbyId = parseUUID(body.lobbyId)
  if (!lobbyId) return NextResponse.json({ error: 'lobbyId must be a valid UUID' }, { status: 400 })

  const { data: membership } = await supabase
    .from('study_lobby_memberships')
    .select('id, lobby_id, user_id, state')
    .eq('lobby_id', lobbyId)
    .eq('user_id', user.id)
    .in('state', ['queued', 'active'])
    .maybeSingle<MembershipRow>()

  if (!membership) return NextResponse.json({ ok: true }, { status: 200 })

  const { error } = await supabase
    .from('study_lobby_memberships')
    .update({ state: 'left', left_at: new Date().toISOString() })
    .eq('id', membership.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  const { data: memberships } = await supabase
    .from('study_lobby_memberships')
    .select('state')
    .eq('lobby_id', lobbyId)
    .in('state', ['queued', 'active'])

  const rows = memberships || []
  const activeCount = rows.filter((item: { state: string }) => item.state === 'active').length
  const queuedCount = rows.filter((item: { state: string }) => item.state === 'queued').length

  return NextResponse.json({ ok: true, active_count: activeCount, queued_count: queuedCount }, { status: 200 })
}
