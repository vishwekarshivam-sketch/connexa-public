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
    title: 'Your weekend match is ready',
    body: 'Pool A just opened a fresh connection. Step in before the window cools.',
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
    title: 'New Pool B match',
    body: 'A study match just opened. The corridor is live if you want to start first.',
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
    title: `New message from ${actorName}`,
    body: 'Your chat has new activity waiting.',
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
    title: `${actorName} sent you a message`,
    body: 'Open the chat when you are ready.',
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
