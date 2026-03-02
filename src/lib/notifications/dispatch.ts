import { notificationMetaLabel } from '@/lib/notifications/catalog'
import { sendNotificationEmail } from '@/lib/notifications/email-adapter'
import { sendPushNotification } from '@/lib/notifications/push-adapter'
import type { NotificationRow } from '@/lib/notifications/types'

type AdminClient = ReturnType<typeof import('@/lib/supabase/admin').createAdminClient>

async function recordAttempt(
  admin: AdminClient,
  notificationId: string,
  provider: string,
  result: string,
  responseCode: string,
  responseBody: string,
) {
  await admin.from('notification_delivery_attempts').insert({
    notification_id: notificationId,
    provider,
    result,
    response_code: responseCode,
    response_body: responseBody,
  })
}

async function loadActorAndDevices(admin: AdminClient, row: NotificationRow) {
  const [actorRes, devicesRes] = await Promise.all([
    row.actor_user_id
      ? admin.from('profiles').select('id, name, photos').eq('id', row.actor_user_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    row.channel === 'push'
      ? admin
        .from('notification_devices')
        .select('push_token')
        .eq('user_id', row.user_id)
        .is('invalidated_at', null)
        .eq('push_enabled', true)
      : Promise.resolve({ data: [], error: null }),
  ])

  if (actorRes.error) {
    throw new Error(actorRes.error.message)
  }
  if (devicesRes.error) {
    throw new Error(devicesRes.error.message)
  }

  return {
    actor: actorRes.data as { id: string; name: string | null; photos?: string[] | null } | null,
    devices: (devicesRes.data || []) as Array<{ push_token: string }>,
  }
}

export async function dispatchDueNotifications(admin: AdminClient, limit = 100) {
  const { data, error } = await admin
    .from('notifications')
    .select('*')
    .in('channel', ['push', 'email'])
    .eq('state', 'queued')
    .lte('scheduled_for', new Date().toISOString())
    .order('scheduled_for', { ascending: true })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to load due notifications: ${error.message}`)
  }

  let sent = 0
  let failed = 0

  for (const row of (data || []) as NotificationRow[]) {
    try {
      const { actor, devices } = await loadActorAndDevices(admin, row)
      const metaLabel = notificationMetaLabel(row.kind)

      if (row.channel === 'push') {
        if (devices.length === 0) {
          await admin
            .from('notifications')
            .update({
              state: 'suppressed',
              error_code: 'NO_DEVICE',
              error_message: 'No push-capable device is registered.',
            })
            .eq('id', row.id)
          await recordAttempt(admin, row.id, 'adapter', 'suppressed', 'NO_DEVICE', 'No push device registered')
          continue
        }

        const device = devices[0]
        const pushResult = await sendPushNotification({
          token: device.push_token,
          title: row.title,
          body: row.body,
          payload: {
            ...(row.payload || {}),
            metaLabel,
            actorName: actor?.name || null,
          },
        })

        if (!pushResult.ok) {
          failed += 1
          await admin
            .from('notifications')
            .update({
              state: 'failed',
              error_code: pushResult.code,
              error_message: 'Push adapter failed to deliver notification.',
            })
            .eq('id', row.id)
          await recordAttempt(admin, row.id, 'adapter', 'failed', pushResult.code, 'Push adapter failed')
          continue
        }

        await admin
          .from('notifications')
          .update({
            state: 'sent',
            sent_at: new Date().toISOString(),
            error_code: null,
            error_message: null,
          })
          .eq('id', row.id)
        await recordAttempt(admin, row.id, 'adapter', 'sent', pushResult.code, pushResult.providerMessageId || '')
        sent += 1
        continue
      }

      const { data: recipientProfile } = await admin
        .from('profiles')
        .select('name')
        .eq('id', row.user_id)
        .maybeSingle()
      const recipientName = (recipientProfile as { name?: string | null } | null)?.name?.trim() || 'there'
      const emailResult = await sendNotificationEmail({
        to: row.user_id,
        subject: row.title,
        body: `${row.body}\n\nOpen Connexa: ${row.cta_href || '/matches'}\n\nFor ${recipientName}.`,
      })

      if (!emailResult.ok) {
        failed += 1
        await admin
          .from('notifications')
          .update({
            state: 'failed',
            error_code: emailResult.code,
            error_message: 'Email adapter failed to deliver notification.',
          })
          .eq('id', row.id)
        await recordAttempt(admin, row.id, 'smtp', 'failed', emailResult.code, 'Email adapter failed')
        continue
      }

      await admin
        .from('notifications')
        .update({
          state: 'sent',
          sent_at: new Date().toISOString(),
          error_code: null,
          error_message: null,
        })
        .eq('id', row.id)
      await recordAttempt(admin, row.id, 'smtp', 'sent', emailResult.code, 'Email adapter stub accepted')
      sent += 1
    } catch (error) {
      failed += 1
      await admin
        .from('notifications')
        .update({
          state: 'failed',
          error_code: 'DISPATCH_ERROR',
          error_message: error instanceof Error ? error.message : 'Unexpected dispatch error',
        })
        .eq('id', row.id)
      await recordAttempt(
        admin,
        row.id,
        row.channel === 'push' ? 'adapter' : 'smtp',
        'failed',
        'DISPATCH_ERROR',
        error instanceof Error ? error.message : 'Unexpected dispatch error',
      )
    }
  }

  return { sent, failed, total: (data || []).length }
}
