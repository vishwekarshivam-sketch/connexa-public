import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { invalidateNotificationDevice, registerNotificationDevice } from '@/lib/notifications/service'
import { log, SEC, newCorrelationId } from '@/lib/logger'
import type { RegisterNotificationDeviceDto } from '@/lib/notifications/types'

export async function POST(request: Request) {
  const cid = newCorrelationId()

  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      log.security(SEC.AUTH_FAILED, { cid, route: 'notification_devices_post' })
      return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json().catch(() => null) as RegisterNotificationDeviceDto | null
    if (!body?.pushToken || !body.platform || body.provider !== 'adapter') {
      return NextResponse.json({ code: 'BAD_REQUEST', message: 'Invalid device payload' }, { status: 400 })
    }

    await registerNotificationDevice(user.id, body)
    return NextResponse.json({ ok: true }, { status: 200 })
  } catch (error) {
    log.error('notification_devices_post_failed', error, { cid })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const cid = newCorrelationId()

  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      log.security(SEC.AUTH_FAILED, { cid, route: 'notification_devices_delete' })
      return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json().catch(() => null) as { pushToken?: string } | null
    if (!body?.pushToken) {
      return NextResponse.json({ code: 'BAD_REQUEST', message: 'pushToken is required' }, { status: 400 })
    }

    await invalidateNotificationDevice(user.id, body.pushToken)
    return NextResponse.json({ ok: true }, { status: 200 })
  } catch (error) {
    log.error('notification_devices_delete_failed', error, { cid })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 })
  }
}
