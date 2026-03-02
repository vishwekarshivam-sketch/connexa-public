import { channelEnabledForKind, ensurePreferenceRow } from '@/lib/notifications/preferences'
import { nextNotificationWindow } from '@/lib/notifications/quiet-hours'
import type { NotificationEnvelope, NotificationPreferencesSnapshot, NotificationRow } from '@/lib/notifications/types'

type AdminClient = ReturnType<typeof import('@/lib/supabase/admin').createAdminClient>

export async function loadRecipientPreferences(admin: AdminClient, userId: string): Promise<NotificationPreferencesSnapshot> {
  const { data, error } = await admin
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load notification preferences: ${error.message}`)
  }

  const next = ensurePreferenceRow(userId, data)

  if (!data) {
    const { error: upsertError } = await admin
      .from('notification_preferences')
      .upsert(next, { onConflict: 'user_id' })

    if (upsertError) {
      throw new Error(`Failed to create notification preferences: ${upsertError.message}`)
    }
  }

  return next
}

function buildNotificationRow(
  preferences: NotificationPreferencesSnapshot,
  envelope: NotificationEnvelope,
  channel: 'in_app' | 'push' | 'email',
): Omit<NotificationRow, 'id' | 'created_at'> | null {
  if (!channelEnabledForKind(preferences, envelope.kind, channel)) return null

  const scheduledBase = envelope.scheduledFor ? new Date(envelope.scheduledFor) : new Date()
  const scheduledFor = channel === 'in_app'
    ? new Date()
    : nextNotificationWindow(preferences, scheduledBase)

  const state = channel === 'in_app' ? 'sent' : 'queued'
  const sentAt = channel === 'in_app' ? new Date().toISOString() : null

  return {
    user_id: envelope.recipientUserId,
    kind: envelope.kind,
    channel,
    state,
    title: envelope.title,
    body: envelope.body,
    cta_href: envelope.ctaHref || null,
    actor_user_id: envelope.actorUserId || null,
    match_id: envelope.matchId || null,
    message_id: envelope.messageId || null,
    dedupe_key: envelope.dedupeKey,
    batch_key: envelope.batchKey || null,
    scheduled_for: scheduledFor.toISOString(),
    sent_at: sentAt,
    read_at: null,
    error_code: null,
    error_message: null,
    payload: envelope.payload || {},
    updated_at: new Date().toISOString(),
  }
}

export async function enqueueNotification(admin: AdminClient, envelope: NotificationEnvelope) {
  const preferences = await loadRecipientPreferences(admin, envelope.recipientUserId)
  const rows = envelope.channels
    .map((channel) => buildNotificationRow(preferences, envelope, channel))
    .filter((row): row is NonNullable<typeof row> => Boolean(row))

  if (rows.length === 0) {
    return { inserted: 0, suppressed: envelope.channels.length }
  }

  const { error } = await admin
    .from('notifications')
    .upsert(rows, { onConflict: 'user_id,channel,dedupe_key' })

  if (error) {
    throw new Error(`Failed to enqueue notifications: ${error.message}`)
  }

  return { inserted: rows.length, suppressed: envelope.channels.length - rows.length }
}

export async function enqueueNotifications(admin: AdminClient, envelopes: NotificationEnvelope[]) {
  let inserted = 0
  let suppressed = 0

  for (const envelope of envelopes) {
    const result = await enqueueNotification(admin, envelope)
    inserted += result.inserted
    suppressed += result.suppressed
  }

  return { inserted, suppressed }
}
