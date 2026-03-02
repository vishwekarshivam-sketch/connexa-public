import { createAdminClient } from '@/lib/supabase/admin'
import { notificationMetaLabel } from '@/lib/notifications/catalog'
import { enqueueNotification } from '@/lib/notifications/enqueue'
import { ensurePreferenceRow, fromPreferencesDto, toPreferencesDto } from '@/lib/notifications/preferences'
import { buildMatchDropEnvelope, buildNewMessageEnvelopes, buildPoolBMatchEnvelope } from '@/lib/notifications/templates'
import type {
  NotificationEventRow,
  NotificationFeedItemDto,
  NotificationFeedResponse,
  NotificationPreferencesDto,
  NotificationPreferencesSnapshot,
  NotificationRow,
} from '@/lib/notifications/types'

export async function getNotificationPreferences(userId: string): Promise<NotificationPreferencesSnapshot> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load notification preferences: ${error.message}`)
  }

  const row = ensurePreferenceRow(userId, data)

  if (!data) {
    const { error: upsertError } = await admin
      .from('notification_preferences')
      .upsert(row, { onConflict: 'user_id' })

    if (upsertError) {
      throw new Error(`Failed to create default notification preferences: ${upsertError.message}`)
    }
  }

  return row
}

export async function saveNotificationPreferences(userId: string, dto: NotificationPreferencesDto) {
  const admin = createAdminClient()
  const row = fromPreferencesDto(userId, dto)
  const { error } = await admin
    .from('notification_preferences')
    .upsert(row, { onConflict: 'user_id' })

  if (error) {
    throw new Error(`Failed to save notification preferences: ${error.message}`)
  }

  return toPreferencesDto(row)
}

export async function registerNotificationDevice(userId: string, input: { platform: 'web' | 'ios' | 'android'; provider: 'adapter'; pushToken: string }) {
  const admin = createAdminClient()
  const tokenHash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input.pushToken))
  const digest = Array.from(new Uint8Array(tokenHash)).map((value) => value.toString(16).padStart(2, '0')).join('')

  const { error } = await admin
    .from('notification_devices')
    .upsert({
      user_id: userId,
      platform: input.platform,
      provider: input.provider,
      push_token: input.pushToken,
      push_enabled: true,
      last_seen_at: new Date().toISOString(),
      invalidated_at: null,
      token_hash: digest,
    }, { onConflict: 'user_id,push_token' })

  if (error) {
    throw new Error(`Failed to register notification device: ${error.message}`)
  }
}

export async function invalidateNotificationDevice(userId: string, pushToken: string) {
  const admin = createAdminClient()
  const { error } = await admin
    .from('notification_devices')
    .update({
      push_enabled: false,
      invalidated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('push_token', pushToken)

  if (error) {
    throw new Error(`Failed to invalidate notification device: ${error.message}`)
  }
}

async function loadActor(admin: ReturnType<typeof createAdminClient>, userId: string | null) {
  if (!userId) return null
  const { data, error } = await admin
    .from('profiles')
    .select('id, name, photos')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load actor profile: ${error.message}`)
  }

  return (data || null) as { id: string; name: string | null; photos?: string[] | null } | null
}

async function processOneEvent(admin: ReturnType<typeof createAdminClient>, event: NotificationEventRow) {
  if (event.event_kind === 'match_drop') {
    await enqueueNotification(admin, buildMatchDropEnvelope(event))
    return
  }

  if (event.event_kind === 'pool_b_match') {
    await enqueueNotification(admin, buildPoolBMatchEnvelope(event))
    return
  }

  const actor = await loadActor(admin, event.actor_user_id)
  if (!actor) {
    throw new Error('Message notification event has no actor.')
  }

  const { inApp, push } = buildNewMessageEnvelopes(event, actor, event.created_at)
  await enqueueNotification(admin, inApp)

  const { data: existingPush } = await admin
    .from('notifications')
    .select('id, payload')
    .eq('user_id', event.recipient_user_id)
    .eq('channel', 'push')
    .eq('dedupe_key', push.dedupeKey)
    .maybeSingle()

  const priorCount = Number((existingPush as { payload?: { messageCount?: number } } | null)?.payload?.messageCount || 0)
  push.body = priorCount > 0 ? `${actor.name?.trim() || 'Someone'} sent ${priorCount + 1} messages.` : push.body
  push.payload = {
    ...(push.payload || {}),
    messageCount: priorCount + 1,
  }
  await enqueueNotification(admin, push)
}

export async function processNotificationEvents(limit = 100) {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('notification_event_queue')
    .select('*')
    .eq('status', 'pending')
    .lte('available_at', new Date().toISOString())
    .order('created_at', { ascending: true })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to load notification events: ${error.message}`)
  }

  let processed = 0
  let failed = 0

  for (const event of (data || []) as NotificationEventRow[]) {
    const { data: claimed } = await admin
      .from('notification_event_queue')
      .update({
        status: 'processing',
        attempts: event.attempts + 1,
      })
      .eq('id', event.id)
      .eq('status', 'pending')
      .select('id')
      .maybeSingle()

    if (!claimed) continue

    try {
      await processOneEvent(admin, event)
      await admin
        .from('notification_event_queue')
        .update({
          status: 'processed',
          processed_at: new Date().toISOString(),
          last_error: null,
        })
        .eq('id', event.id)
      processed += 1
    } catch (err) {
      failed += 1
      await admin
        .from('notification_event_queue')
        .update({
          status: 'failed',
          last_error: err instanceof Error ? err.message : 'Unexpected event processing error',
        })
        .eq('id', event.id)
    }
  }

  return { processed, failed, total: (data || []).length }
}

export async function getNotificationFeed(userId: string, limit = 20, state: 'unread' | 'all' = 'all'): Promise<NotificationFeedResponse> {
  const admin = createAdminClient()
  await processNotificationEvents(50)

  let query = admin
    .from('notifications')
    .select('*, actor:profiles!notifications_actor_user_id_fkey(id, name, photos)', { count: 'exact' })
    .eq('user_id', userId)
    .eq('channel', 'in_app')
    .in('state', ['sent', 'read'])
    .order('created_at', { ascending: false })
    .limit(limit)

  if (state === 'unread') {
    query = query.eq('state', 'sent')
  }

  const { data, error } = await query

  if (error) {
    throw new Error(`Failed to load notification feed: ${error.message}`)
  }

  const { count: unreadCount, error: unreadError } = await admin
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('channel', 'in_app')
    .eq('state', 'sent')

  if (unreadError) {
    throw new Error(`Failed to count unread notifications: ${unreadError.message}`)
  }

  const items = ((data || []) as Array<NotificationRow & { actor?: { id: string; name: string | null; photos?: string[] | null } | null }>).map((row) => {
    const item: NotificationFeedItemDto = {
      id: row.id,
      kind: row.kind,
      title: row.title,
      body: row.body,
      ctaHref: row.cta_href,
      state: row.state === 'read' ? 'read' : 'unread',
      createdAt: row.created_at,
      sentAt: row.sent_at,
      metaLabel: notificationMetaLabel(row.kind),
    }

    if (row.actor?.id) {
      item.actor = {
        id: row.actor.id,
        name: row.actor.name || 'Someone',
        photo: row.actor.photos?.[0] || null,
      }
    }

    return item
  })

  return {
    items,
    unreadCount: unreadCount || 0,
  }
}

export async function markNotificationsRead(userId: string, notificationIds?: string[], markAllRead = false) {
  const admin = createAdminClient()
  let query = admin
    .from('notifications')
    .update({
      state: 'read',
      read_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('channel', 'in_app')
    .eq('state', 'sent')

  if (markAllRead) {
    const { error } = await query
    if (error) {
      throw new Error(`Failed to mark notifications as read: ${error.message}`)
    }
    return
  }

  const ids = (notificationIds || []).filter(Boolean)
  if (ids.length === 0) return

  const { error } = await query.in('id', ids)
  if (error) {
    throw new Error(`Failed to mark notifications as read: ${error.message}`)
  }
}

export async function suppressPendingMatchPushes(userId: string, matchId: string) {
  const admin = createAdminClient()
  const { error } = await admin
    .from('notifications')
    .update({
      state: 'suppressed',
      error_code: 'THREAD_OPENED',
      error_message: 'Recipient opened the chat before batched push dispatch.',
    })
    .eq('user_id', userId)
    .eq('channel', 'push')
    .eq('kind', 'new_message_batch')
    .eq('match_id', matchId)
    .eq('state', 'queued')

  if (error) {
    throw new Error(`Failed to suppress pending match pushes: ${error.message}`)
  }
}
