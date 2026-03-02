import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { log, SEC, newCorrelationId } from '@/lib/logger'
import { parseUUID } from '@/lib/api-validation'

const VALID_ACTIONS = ['request', 'accept', 'decline', 'cancel'] as const
type ShiftAction = (typeof VALID_ACTIONS)[number]

const VALID_INTENTS = ['friendship', 'dating'] as const
type RelationshipIntent = (typeof VALID_INTENTS)[number]

export async function POST(req: Request) {
  const cid = newCorrelationId()

  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      log.security(SEC.AUTH_FAILED, { cid, reason: 'no_session' })
      return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ code: 'BAD_REQUEST', message: 'Invalid JSON body' }, { status: 400 })
    }

    const { match_id, target_mode, action } = body as Record<string, unknown>

    const parsedMatchId = parseUUID(match_id)
    if (!parsedMatchId) {
      return NextResponse.json(
        { code: 'INVALID_MATCH_ID', message: 'match_id must be a valid UUID' },
        { status: 400 },
      )
    }

    if (!VALID_ACTIONS.includes(action as ShiftAction)) {
      return NextResponse.json(
        { code: 'INVALID_ACTION', message: 'action must be one of: request, accept, decline, cancel' },
        { status: 400 },
      )
    }

    if (typeof target_mode !== 'string' || target_mode.trim().length === 0) {
      return NextResponse.json(
        { code: 'INVALID_TARGET_MODE', message: 'target_mode must be a non-empty string' },
        { status: 400 },
      )
    }

    // Participant check
    const { data: match, error: matchError } = await supabase
      .from('matches')
      .select('id, user1, user2')
      .eq('id', parsedMatchId)
      .maybeSingle()

    if (matchError) {
      log.error('mode_shift_match_lookup_failed', matchError, { cid, userId: user.id, matchId: parsedMatchId })
      return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to look up match' }, { status: 500 })
    }

    if (!match || (match.user1 !== user.id && match.user2 !== user.id)) {
      log.security(SEC.FORBIDDEN, { cid, userId: user.id, matchId: parsedMatchId, reason: 'not_participant' })
      return NextResponse.json({ code: 'FORBIDDEN', message: 'Not a participant of this match' }, { status: 403 })
    }

    if (action === 'request') {
      const { data: shift, error: insertError } = await supabase
        .from('conversation_mode_shifts')
        .insert({
          match_id: parsedMatchId,
          from_user: user.id,
          to_mode: target_mode.trim(),
          status: 'requested',
        })
        .select()
        .single()

      if (insertError) {
        // Partial unique index violation → 409
        if (insertError.code === '23505') {
          return NextResponse.json(
            { code: 'DUPLICATE_REQUEST', message: 'A mode shift request is already pending for this match' },
            { status: 409 },
          )
        }
        log.error('mode_shift_insert_failed', insertError, { cid, userId: user.id, matchId: parsedMatchId })
        return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to create mode shift request' }, { status: 500 })
      }

      log.info('mode_shift_requested', { cid, userId: user.id, matchId: parsedMatchId, toMode: target_mode })
      return NextResponse.json(shift, { status: 201 })
    }

    // accept / decline / cancel — update the pending request
    const statusMap: Record<string, string> = {
      accept: 'accepted',
      decline: 'declined',
      cancel: 'cancelled',
    }
    const newStatus = statusMap[action as string]

    const { data: shift, error: updateError } = await supabase
      .from('conversation_mode_shifts')
      .update({ status: newStatus, acted_by: user.id, updated_at: new Date().toISOString() })
      .eq('match_id', parsedMatchId)
      .eq('status', 'requested')
      .select()
      .maybeSingle()

    if (updateError) {
      log.error('mode_shift_update_failed', updateError, { cid, userId: user.id, matchId: parsedMatchId })
      return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to update mode shift' }, { status: 500 })
    }

    if (!shift) {
      return NextResponse.json(
        { code: 'NOT_FOUND', message: 'No pending mode shift request found for this match' },
        { status: 404 },
      )
    }

    // On accept: if target_mode maps to a relationship_intent, update matches
    if (action === 'accept' && VALID_INTENTS.includes(target_mode.trim() as RelationshipIntent)) {
      await supabase
        .from('matches')
        .update({ relationship_intent: target_mode.trim() })
        .eq('id', parsedMatchId)
    }

    log.info('mode_shift_acted', { cid, userId: user.id, matchId: parsedMatchId, action, newStatus })
    return NextResponse.json(shift, { status: 200 })
  } catch (err) {
    log.error('mode_shift_unhandled', err, { cid })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 })
  }
}
