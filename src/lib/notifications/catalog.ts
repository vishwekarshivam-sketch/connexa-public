import type { NotificationKind } from '@/lib/notifications/types'

export function notificationMetaLabel(kind: NotificationKind) {
  if (kind === 'match_drop') return 'Pool A · Match Drop'
  if (kind === 'pool_b_match') return 'Pool B · Instant Match'
  return 'Chat · New Message'
}

export function notificationDefaultCta(kind: NotificationKind, matchId?: string | null) {
  if (kind === 'new_message_batch' && matchId) return `/chat/${matchId}`
  return '/matches'
}
