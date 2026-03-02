import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { log, SEC, newCorrelationId } from '@/lib/logger'

const VALID_MATCH_MODES = ['ai', 'manual'] as const
type MatchMode = (typeof VALID_MATCH_MODES)[number]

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

    const { match_mode, ai_consent } = body as Record<string, unknown>

    if (!VALID_MATCH_MODES.includes(match_mode as MatchMode)) {
      return NextResponse.json(
        { code: 'INVALID_MATCH_MODE', message: 'match_mode must be "ai" or "manual"' },
        { status: 400 },
      )
    }

    if (typeof ai_consent !== 'boolean') {
      return NextResponse.json(
        { code: 'INVALID_AI_CONSENT', message: 'ai_consent must be a boolean' },
        { status: 400 },
      )
    }

    const { data, error: updateError } = await supabase
      .from('profiles')
      .update({ match_mode, ai_consent, updated_at: new Date().toISOString() })
      .eq('id', user.id)
      .select('match_mode, ai_consent')
      .single()

    if (updateError) {
      log.error('match_mode_update_failed', updateError, { cid, userId: user.id })
      return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to update match mode' }, { status: 500 })
    }

    log.info('match_mode_updated', { cid, userId: user.id, match_mode })
    return NextResponse.json(data, { status: 200 })
  } catch (err) {
    log.error('match_mode_unhandled', err, { cid })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 })
  }
}
