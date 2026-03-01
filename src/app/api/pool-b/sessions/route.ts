import { NextResponse } from 'next/server'
import {
  buildPoolBundle,
  ensurePoolMembership,
  getCurrentPoolSession,
  getPoolById,
  parseSessionCreateInput,
  requirePoolBContext,
  safeDbError,
} from '@/lib/pool-b-server'

export async function POST(request: Request) {
  const ctx = await requirePoolBContext()
  if (ctx instanceof NextResponse) return ctx

  const input = parseSessionCreateInput(await request.json())

  if (!input.poolId) return NextResponse.json({ error: 'poolId must be a valid UUID' }, { status: 400 })
  if (!input.topic || input.topic.length < 3) {
    return NextResponse.json({ error: 'Topic must be at least 3 characters.' }, { status: 400 })
  }

  const pool = await getPoolById(ctx.supabase, input.poolId)
  if (!pool) return NextResponse.json({ error: 'Pool not found' }, { status: 404 })
  if (!pool.charter_completed_at) {
    return NextResponse.json({ error: 'Pool charter is required before starting sessions.' }, { status: 400 })
  }

  const membership = await ensurePoolMembership(ctx.supabase, input.poolId, ctx.userId)
  if (membership.response) return membership.response

  const open = await getCurrentPoolSession(ctx.supabase, input.poolId)
  if (open) {
    const bundle = await buildPoolBundle(ctx.supabase, input.poolId)
    return NextResponse.json({ error: 'An open pool session already exists.', bundle }, { status: 409 })
  }

  const { data: session, error } = await ctx.supabase
    .from('pool_sessions')
    .insert({
      pool_id: input.poolId,
      started_by: ctx.userId,
      topic: input.topic,
      planned_minutes: input.minutes,
      declaration: input.declaration,
      status: 'proposed',
    })
    .select('*')
    .single()

  if (error || !session) return NextResponse.json({ error: safeDbError(error, 'Could not create session.') }, { status: 400 })

  const { error: participantError } = await ctx.supabase
    .from('pool_session_participants')
    .insert({
      session_id: session.id,
      user_id: ctx.userId,
      response_state: 'proposed',
    })

  if (participantError) return NextResponse.json({ error: safeDbError(participantError) }, { status: 400 })

  await ctx.supabase
    .from('pool_members')
    .update({ sessions_joined: (membership.member?.sessions_joined || 0) + 1 })
    .eq('pool_id', input.poolId)
    .eq('user_id', ctx.userId)

  const bundle = await buildPoolBundle(ctx.supabase, input.poolId)
  return NextResponse.json(bundle, { status: 201 })
}
