import { NextResponse } from 'next/server'
import { buildPoolBundle, ensurePoolMembership, parsePresenceInput, requirePoolBContext, safeDbError } from '@/lib/pool-b-server'
import type { PoolSession } from '@/lib/pool-b'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(request: Request, context: RouteContext) {
  const ctx = await requirePoolBContext()
  if (ctx instanceof NextResponse) return ctx

  const { id } = await context.params
  const sessionId = String(id || '').trim()

  const { data: session } = await ctx.supabase
    .from('pool_sessions')
    .select('*')
    .eq('id', sessionId)
    .maybeSingle<PoolSession>()

  if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 })
  if (session.status !== 'active') {
    return NextResponse.json({ error: 'Session is not active' }, { status: 400 })
  }

  const membership = await ensurePoolMembership(ctx.supabase, session.pool_id, ctx.userId)
  if (membership.response) return membership.response

  const { data: participant } = await ctx.supabase
    .from('pool_session_participants')
    .select('id, response_state')
    .eq('session_id', session.id)
    .eq('user_id', ctx.userId)
    .eq('response_state', 'accepted')
    .maybeSingle<{ id: number; response_state: 'accepted' }>()

  if (!participant) return NextResponse.json({ error: 'Join session before updating presence' }, { status: 403 })

  const state = parsePresenceInput(await request.json())
  if (!state) return NextResponse.json({ error: 'Valid presence state is required' }, { status: 400 })

  const { error } = await ctx.supabase
    .from('pool_session_presence')
    .upsert(
      {
        pool_session_id: session.id,
        user_id: ctx.userId,
        presence_state: state,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'pool_session_id,user_id' },
    )

  if (error) return NextResponse.json({ error: safeDbError(error) }, { status: 400 })

  const bundle = await buildPoolBundle(ctx.supabase, session.pool_id)
  return NextResponse.json(bundle, { status: 200 })
}
