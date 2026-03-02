import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getNotificationFeed, markNotificationsRead } from '@/lib/notifications/service'
import { log, SEC, newCorrelationId } from '@/lib/logger'

export async function GET(request: Request) {
  const cid = newCorrelationId()

  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      log.security(SEC.AUTH_FAILED, { cid, route: 'notifications_get' })
      return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(request.url)
    const limit = Math.max(1, Math.min(50, Number(url.searchParams.get('limit') || '20')))
    const state = url.searchParams.get('state') === 'unread' ? 'unread' : 'all'
    const feed = await getNotificationFeed(user.id, limit, state)
    return NextResponse.json(feed, { status: 200 })
  } catch (error) {
    log.error('notifications_get_failed', error, { cid })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const cid = newCorrelationId()

  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      log.security(SEC.AUTH_FAILED, { cid, route: 'notifications_patch' })
      return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json().catch(() => null) as { notificationIds?: string[]; markAllRead?: boolean } | null
    await markNotificationsRead(user.id, body?.notificationIds, Boolean(body?.markAllRead))
    const feed = await getNotificationFeed(user.id, 20, 'all')
    return NextResponse.json(feed, { status: 200 })
  } catch (error) {
    log.error('notifications_patch_failed', error, { cid })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 })
  }
}
