import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { buildPoolBundle, ensurePoolMembership, parseSessionActionInput, requirePoolBContext, safeDbError } from '@/lib/pool-b-server'
import type { PoolSession } from '@/lib/pool-b'
import { log, SEC } from '@/lib/logger'

const VALID_POOL_SESSION_ACTIONS = [
  'accept_start', 'decline_start', 'join_active',
  'request_extend', 'confirm_extend', 'close',
  'presence_ping', 'declare',
] as const

type RouteContext = {
  params: Promise<{ id: string }>
}

async function ensureParticipant(
  supabase: SupabaseClient,
  sessionId: string,
  userId: string,
  responseState: 'proposed' | 'accepted' | 'declined' | 'left' = 'proposed',
) {
  return supabase
    .from('pool_session_participants')
    .upsert(
      {
        session_id: sessionId,
        user_id: userId,
        response_state: responseState,
        responded_at: new Date().toISOString(),
        joined_at: responseState === 'accepted' ? new Date().toISOString() : null,
      },
      { onConflict: 'session_id,user_id' },
    )
}

async function isAcceptedParticipant(supabase: SupabaseClient, sessionId: string, userId: string): Promise<boolean> {
  const { data } = await supabase
    .from('pool_session_participants')
    .select('id')
    .eq('session_id', sessionId)
    .eq('user_id', userId)
    .eq('response_state', 'accepted')
    .maybeSingle()
  return Boolean(data)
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

  const membership = await ensurePoolMembership(ctx.supabase, session.pool_id, ctx.userId, ctx.correlationId)
  if (membership.response) return membership.response

  const cid = ctx.correlationId
  const input = parseSessionActionInput(await request.json())

  if (!VALID_POOL_SESSION_ACTIONS.includes(input.action as (typeof VALID_POOL_SESSION_ACTIONS)[number])) {
    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 })
  }

  if (input.action === 'accept_start') {
    if (session.status !== 'proposed') return NextResponse.json({ error: 'Session is not awaiting acceptance' }, { status: 400 })
    if (session.started_by === ctx.userId) return NextResponse.json({ error: 'Another member must accept this session' }, { status: 400 })

    const now = Date.now()
    const autoCloseAt = new Date(now + session.planned_minutes * 60 * 1000).toISOString()

    const { error } = await ctx.supabase
      .from('pool_sessions')
      .update({
        status: 'active',
        accepted_by: ctx.userId,
        started_at: new Date(now).toISOString(),
        auto_close_at: autoCloseAt,
      })
      .eq('id', session.id)
      .eq('status', 'proposed')

    if (error) return NextResponse.json({ error: safeDbError(error) }, { status: 400 })

    const proposer = await ensureParticipant(ctx.supabase, session.id, session.started_by, 'accepted')
    if (proposer.error) return NextResponse.json({ error: safeDbError(proposer.error) }, { status: 400 })
    const accepter = await ensureParticipant(ctx.supabase, session.id, ctx.userId, 'accepted')
    if (accepter.error) return NextResponse.json({ error: safeDbError(accepter.error) }, { status: 400 })

    const { error: presenceError } = await ctx.supabase
      .from('pool_session_presence')
      .upsert(
        {
          pool_session_id: session.id,
          user_id: ctx.userId,
          presence_state: 'focusing',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'pool_session_id,user_id' },
      )

    if (presenceError) return NextResponse.json({ error: safeDbError(presenceError) }, { status: 400 })
    log.security(SEC.SESSION_STARTED, { cid, sessionId: session.id, poolId: session.pool_id, acceptedBy: ctx.userId, proposedBy: session.started_by, plannedMinutes: session.planned_minutes })
  } else if (input.action === 'decline_start') {
    if (session.status !== 'proposed') return NextResponse.json({ error: 'Session is not awaiting acceptance' }, { status: 400 })
    if (session.started_by === ctx.userId) return NextResponse.json({ error: 'Starter cannot decline their own proposal' }, { status: 400 })

    const participant = await ensureParticipant(ctx.supabase, session.id, ctx.userId, 'declined')
    if (participant.error) return NextResponse.json({ error: safeDbError(participant.error) }, { status: 400 })

    const { error } = await ctx.supabase
      .from('pool_sessions')
      .update({
        status: 'cancelled',
        close_reason: 'declined',
      })
      .eq('id', session.id)
      .eq('status', 'proposed')

    if (error) return NextResponse.json({ error: safeDbError(error) }, { status: 400 })
  } else if (input.action === 'join_active') {
    if (session.status !== 'active') return NextResponse.json({ error: 'Session must be active' }, { status: 400 })

    const participant = await ensureParticipant(ctx.supabase, session.id, ctx.userId, 'accepted')
    if (participant.error) return NextResponse.json({ error: safeDbError(participant.error) }, { status: 400 })

    const { error: presenceError } = await ctx.supabase
      .from('pool_session_presence')
      .upsert(
        {
          pool_session_id: session.id,
          user_id: ctx.userId,
          presence_state: 'focusing',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'pool_session_id,user_id' },
      )

    if (presenceError) return NextResponse.json({ error: safeDbError(presenceError) }, { status: 400 })
  } else if (input.action === 'request_extend') {
    if (session.status !== 'active') return NextResponse.json({ error: 'Session must be active' }, { status: 400 })
    if (session.extend_requested_by) return NextResponse.json({ error: 'Extension already requested' }, { status: 409 })

    const { error } = await ctx.supabase
      .from('pool_sessions')
      .update({
        extend_requested_by: ctx.userId,
        extend_requested_at: new Date().toISOString(),
        extend_minutes: input.minutes,
      })
      .eq('id', session.id)
      .eq('status', 'active')

    if (error) return NextResponse.json({ error: safeDbError(error) }, { status: 400 })
    log.security(SEC.SESSION_EXTEND_REQUESTED, { cid, sessionId: session.id, poolId: session.pool_id, requestedBy: ctx.userId, minutes: input.minutes })
  } else if (input.action === 'confirm_extend') {
    if (session.status !== 'active') return NextResponse.json({ error: 'Session must be active' }, { status: 400 })
    if (!session.extend_requested_by || !session.extend_minutes) return NextResponse.json({ error: 'No extension request found' }, { status: 400 })
    if (session.extend_requested_by === ctx.userId) return NextResponse.json({ error: 'Waiting for another member to confirm' }, { status: 400 })

    const baseClose = session.auto_close_at ? new Date(session.auto_close_at).getTime() : Date.now()
    const nextClose = new Date(baseClose + session.extend_minutes * 60 * 1000).toISOString()

    const { error } = await ctx.supabase
      .from('pool_sessions')
      .update({
        auto_close_at: nextClose,
        extend_requested_by: null,
        extend_requested_at: null,
        extend_minutes: null,
      })
      .eq('id', session.id)
      .eq('status', 'active')

    if (error) return NextResponse.json({ error: safeDbError(error) }, { status: 400 })
    log.security(SEC.SESSION_EXTEND_CONFIRMED, { cid, sessionId: session.id, poolId: session.pool_id, confirmedBy: ctx.userId, nextClose })
  } else if (input.action === 'close') {
    if (!['active', 'proposed'].includes(session.status)) {
      return NextResponse.json({ error: 'Session is already closed' }, { status: 400 })
    }

    const isAnchor = membership.member?.role === 'anchor'
    const isProposer = session.started_by === ctx.userId
    const isParticipant = await isAcceptedParticipant(ctx.supabase, session.id, ctx.userId)
    if (!isAnchor && !isProposer && !isParticipant) {
      log.security(SEC.FORBIDDEN, { cid, sessionId: session.id, poolId: session.pool_id, userId: ctx.userId, action: 'close', reason: 'not_participant_or_anchor' })
      return NextResponse.json({ error: 'Only session participants or the pool anchor can close this session' }, { status: 403 })
    }

    const closeStatus = session.status === 'proposed' ? 'cancelled' : 'closed'
    const closeReason = input.reason || (closeStatus === 'cancelled' ? 'proposal_withdrawn' : 'manual_close')

    const { error } = await ctx.supabase
      .from('pool_sessions')
      .update({
        status: closeStatus,
        reflection: input.reflection,
        close_reason: closeReason,
        extend_requested_by: null,
        extend_requested_at: null,
        extend_minutes: null,
      })
      .eq('id', session.id)

    if (error) return NextResponse.json({ error: safeDbError(error) }, { status: 400 })

    await ctx.supabase
      .from('pool_members')
      .update({ sessions_completed: (membership.member?.sessions_completed || 0) + 1 })
      .eq('pool_id', session.pool_id)
      .eq('user_id', ctx.userId)

    log.security(SEC.SESSION_CLOSED, { cid, sessionId: session.id, poolId: session.pool_id, closedBy: ctx.userId, closeStatus, closeReason })
  } else if (input.action === 'presence_ping') {
    await ctx.supabase
      .from('pool_session_presence')
      .upsert(
        {
          pool_session_id: session.id,
          user_id: ctx.userId,
          presence_state: 'focusing',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'pool_session_id,user_id' },
      )
  } else if (input.action === 'declare') {
    const isParticipant = await isAcceptedParticipant(ctx.supabase, session.id, ctx.userId)
    const isProposer = session.started_by === ctx.userId
    if (!isParticipant && !isProposer) {
      log.security(SEC.FORBIDDEN, { cid, sessionId: session.id, poolId: session.pool_id, userId: ctx.userId, action: 'declare', reason: 'not_participant' })
      return NextResponse.json({ error: 'Only session participants can update the declaration' }, { status: 403 })
    }

    const declaration = input.reason || input.reflection || ''
    if (!declaration || declaration.trim().length < 3) {
      return NextResponse.json({ error: 'Declaration text is required' }, { status: 400 })
    }

    const { error } = await ctx.supabase
      .from('pool_sessions')
      .update({ declaration: declaration.slice(0, 280) })
      .eq('id', session.id)

    if (error) return NextResponse.json({ error: safeDbError(error) }, { status: 400 })
  } else {
    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 })
  }

  const bundle = await buildPoolBundle(ctx.supabase, session.pool_id)
  return NextResponse.json(bundle, { status: 200 })
}
