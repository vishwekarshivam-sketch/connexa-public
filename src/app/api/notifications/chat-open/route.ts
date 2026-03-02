import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { suppressPendingMatchPushes } from '@/lib/notifications/service'
import { log, SEC, newCorrelationId } from '@/lib/logger'

export async function POST(request: Request) {
  const cid = newCorrelationId()

  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      log.security(SEC.AUTH_FAILED, { cid, route: 'notification_chat_open' })
      return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json().catch(() => null) as { matchId?: string } | null
    if (!body?.matchId) {
      return NextResponse.json({ code: 'BAD_REQUEST', message: 'matchId is required' }, { status: 400 })
    }

    await suppressPendingMatchPushes(user.id, body.matchId)
    return NextResponse.json({ ok: true }, { status: 200 })
  } catch (error) {
    log.error('notification_chat_open_failed', error, { cid })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 })
  }
}
