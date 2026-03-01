import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { slugifyTopic } from '@/lib/study'

type LobbyRow = {
  id: string
  topic_slug: string
  title: string
  capacity: number
}

type MembershipRow = {
  id: number
  lobby_id: string
  topic_slug: string
  user_id: string
  state: 'queued' | 'active' | 'left'
  joined_at: string
  left_at: string | null
  updated_at: string
}

export async function GET(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const url = new URL(request.url)
  const topic = String(url.searchParams.get('topic') || '').trim()

  let lobbyQuery = supabase
    .from('study_topic_lobbies')
    .select('id, topic_slug, title, capacity')
    .order('created_at', { ascending: false })
    .limit(20)

  if (topic) lobbyQuery = lobbyQuery.eq('topic_slug', slugifyTopic(topic))

  const { data: lobbies } = await lobbyQuery
  if (!lobbies || lobbies.length === 0) return NextResponse.json({ lobbies: [] }, { status: 200 })

  const lobbyIds = lobbies.map((lobby: LobbyRow) => lobby.id)
  const { data: memberships } = await supabase
    .from('study_lobby_memberships')
    .select('id, lobby_id, topic_slug, user_id, state, joined_at, left_at, updated_at')
    .in('lobby_id', lobbyIds)

  const rows = (memberships || []) as MembershipRow[]
  const counts = new Map<string, { active: number; queued: number }>()
  for (const row of rows) {
    const current = counts.get(row.lobby_id) || { active: 0, queued: 0 }
    if (row.state === 'active') current.active += 1
    if (row.state === 'queued') current.queued += 1
    counts.set(row.lobby_id, current)
  }

  return NextResponse.json({
    lobbies: (lobbies as LobbyRow[]).map((lobby) => ({
      ...lobby,
      active_count: counts.get(lobby.id)?.active || 0,
      queued_count: counts.get(lobby.id)?.queued || 0,
    })),
  })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json()) as {
    topic?: string
    title?: string
    capacity?: number
  }

  const rawTopic = String(body.topic || '').trim()
  if (!rawTopic) return NextResponse.json({ error: 'topic is required' }, { status: 400 })

  const topicSlug = slugifyTopic(rawTopic)
  if (topicSlug.length < 2) return NextResponse.json({ error: 'topic is invalid' }, { status: 400 })

  const title = String(body.title || rawTopic).trim().slice(0, 96)
  const capacity = Math.max(2, Math.min(16, Math.round(Number(body.capacity) || 8)))

  await supabase.from('study_topic_lobbies').upsert(
    {
      topic_slug: topicSlug,
      title: title || rawTopic,
      capacity,
      created_by: user.id,
    },
    { onConflict: 'topic_slug' },
  )

  const { data: lobby } = await supabase
    .from('study_topic_lobbies')
    .select('id, topic_slug, title, capacity')
    .eq('topic_slug', topicSlug)
    .maybeSingle<LobbyRow>()

  if (!lobby) return NextResponse.json({ error: 'Could not create lobby' }, { status: 500 })

  const { data: existingOpen } = await supabase
    .from('study_lobby_memberships')
    .select('id, state')
    .eq('lobby_id', lobby.id)
    .eq('user_id', user.id)
    .in('state', ['queued', 'active'])
    .maybeSingle<{ id: number; state: 'queued' | 'active' }>()

  if (!existingOpen) {
    const { data: activeMembers } = await supabase
      .from('study_lobby_memberships')
      .select('user_id')
      .eq('lobby_id', lobby.id)
      .eq('state', 'active')

    const activeIds = (activeMembers || []).map((row: { user_id: string }) => row.user_id)

    if (activeIds.length > 0) {
      const [{ data: blockedByMe }, { data: blockedMe }] = await Promise.all([
        supabase
          .from('blocks')
          .select('blocked_id')
          .eq('blocker_id', user.id)
          .in('blocked_id', activeIds),
        supabase
          .from('blocks')
          .select('blocker_id')
          .eq('blocked_id', user.id)
          .in('blocker_id', activeIds),
      ])

      if ((blockedByMe?.length || 0) > 0 || (blockedMe?.length || 0) > 0) {
        return NextResponse.json({ error: 'Cannot join this lobby due to safety constraints' }, { status: 403 })
      }
    }

    const state: 'active' | 'queued' = activeIds.length < lobby.capacity ? 'active' : 'queued'
    const { error } = await supabase.from('study_lobby_memberships').insert({
      lobby_id: lobby.id,
      topic_slug: lobby.topic_slug,
      user_id: user.id,
      state,
    })

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  }

  const { data: memberships } = await supabase
    .from('study_lobby_memberships')
    .select('id, lobby_id, topic_slug, user_id, state, joined_at, left_at, updated_at')
    .eq('lobby_id', lobby.id)
    .in('state', ['queued', 'active'])

  const members = (memberships || []) as MembershipRow[]
  const activeCount = members.filter((member) => member.state === 'active').length
  const queuedCount = members.filter((member) => member.state === 'queued').length
  const self = members.find((member) => member.user_id === user.id) || null

  return NextResponse.json(
    {
      lobby,
      membership: self,
      active_count: activeCount,
      queued_count: queuedCount,
    },
    { status: 200 },
  )
}
