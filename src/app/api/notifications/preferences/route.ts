import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getNotificationPreferences, saveNotificationPreferences } from '@/lib/notifications/service'
import { toPreferencesDto } from '@/lib/notifications/preferences'
import { log, SEC, newCorrelationId } from '@/lib/logger'
import type { NotificationPreferencesDto } from '@/lib/notifications/types'

export async function GET() {
  const cid = newCorrelationId()

  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      log.security(SEC.AUTH_FAILED, { cid, route: 'notification_preferences_get' })
      return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Unauthorized' }, { status: 401 })
    }

    const snapshot = await getNotificationPreferences(user.id)
    return NextResponse.json(toPreferencesDto(snapshot), { status: 200 })
  } catch (error) {
    log.error('notification_preferences_get_failed', error, { cid })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  const cid = newCorrelationId()

  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      log.security(SEC.AUTH_FAILED, { cid, route: 'notification_preferences_put' })
      return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json().catch(() => null) as NotificationPreferencesDto | null
    if (!body) {
      return NextResponse.json({ code: 'BAD_REQUEST', message: 'Invalid JSON body' }, { status: 400 })
    }

    const saved = await saveNotificationPreferences(user.id, body)
    return NextResponse.json(saved, { status: 200 })
  } catch (error) {
    log.error('notification_preferences_put_failed', error, { cid })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 })
  }
}
