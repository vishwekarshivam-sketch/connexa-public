import { NextResponse } from 'next/server'
import { dispatchDueNotifications } from '@/lib/notifications/dispatch'
import { processNotificationEvents } from '@/lib/notifications/service'
import { createAdminClient } from '@/lib/supabase/admin'
import { log, newCorrelationId } from '@/lib/logger'

function authorized(request: Request) {
  const expected = process.env.NOTIFICATION_DISPATCH_SECRET
  if (!expected) return false

  const header = request.headers.get('authorization') || ''
  return header === `Bearer ${expected}`
}

export async function POST(request: Request) {
  const cid = newCorrelationId()

  try {
    if (!authorized(request)) {
      return NextResponse.json({ code: 'FORBIDDEN', message: 'Forbidden' }, { status: 403 })
    }

    const events = await processNotificationEvents(200)
    const summary = await dispatchDueNotifications(createAdminClient(), 200)
    return NextResponse.json({ events, summary }, { status: 200 })
  } catch (error) {
    log.error('notifications_dispatch_failed', error, { cid })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 })
  }
}
