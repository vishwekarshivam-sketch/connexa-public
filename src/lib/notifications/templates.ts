import { notificationDefaultCta } from '@/lib/notifications/catalog'
import { matchDropDedupeKey, messageInAppDedupeKey, messagePushBatchKey, poolBMatchDedupeKey } from '@/lib/notifications/dedupe'
import type { NotificationEnvelope, NotificationEventRow } from '@/lib/notifications/types'

type Actor = {
  id: string
  name: string | null
}

export function buildMatchDropEnvelope(event: NotificationEventRow): NotificationEnvelope {
  const matchId = event.match_id || ''
  return {
    kind: 'match_drop',
    recipientUserId: event.recipient_user_id,
    matchId,
    title: 'Your weekend orbit is open',
    body: 'Pool A opened a fresh orbit. Step in before this window cools.',
    ctaHref: notificationDefaultCta('match_drop', matchId),
    dedupeKey: matchDropDedupeKey(matchId, event.recipient_user_id),
    channels: ['in_app', 'push', 'email'],
    payload: event.payload || {},
    scheduledFor: event.available_at,
  }
}

export function buildPoolBMatchEnvelope(event: NotificationEventRow): NotificationEnvelope {
  const matchId = event.match_id || ''
  return {
    kind: 'pool_b_match',
    recipientUserId: event.recipient_user_id,
    matchId,
    title: 'New Pool B orbit',
    body: 'A study orbit is open in the corridor. Enter when you are ready to start first.',
    ctaHref: notificationDefaultCta('pool_b_match', matchId),
    dedupeKey: poolBMatchDedupeKey(matchId, event.recipient_user_id),
    channels: ['in_app', 'push'],
    payload: event.payload || {},
    scheduledFor: event.available_at,
  }
}

export function buildNewMessageEnvelopes(event: NotificationEventRow, actor: Actor, createdAt: string): { inApp: NotificationEnvelope; push: NotificationEnvelope } {
  const matchId = event.match_id || ''
  const actorName = actor.name?.trim() || 'Someone'
  const inApp: NotificationEnvelope = {
    kind: 'new_message_batch',
    recipientUserId: event.recipient_user_id,
    actorUserId: actor.id,
    matchId,
    messageId: event.message_id,
    title: `New transmission from ${actorName}`,
    body: 'A fresh pulse is waiting in your transmission thread.',
    ctaHref: notificationDefaultCta('new_message_batch', matchId),
    dedupeKey: messageInAppDedupeKey(event.message_id || 0, event.recipient_user_id),
    channels: ['in_app'],
    payload: event.payload || {},
    scheduledFor: createdAt,
  }

  const batchKey = messagePushBatchKey(matchId, event.recipient_user_id, actor.id, createdAt)
  const push: NotificationEnvelope = {
    kind: 'new_message_batch',
    recipientUserId: event.recipient_user_id,
    actorUserId: actor.id,
    matchId,
    messageId: event.message_id,
    title: `${actorName} sent a transmission`,
    body: 'Open the transmission when you are ready.',
    ctaHref: notificationDefaultCta('new_message_batch', matchId),
    dedupeKey: batchKey,
    batchKey,
    channels: ['push'],
    payload: {
      ...(event.payload || {}),
      senderName: actorName,
      senderId: actor.id,
      messageCount: 1,
    },
    scheduledFor: new Date(new Date(createdAt).getTime() + (5 * 60 * 1000)),
  }

  return { inApp, push }
}
