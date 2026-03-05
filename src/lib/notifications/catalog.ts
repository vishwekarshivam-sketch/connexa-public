import type { NotificationKind } from '@/lib/notifications/types'

export function notificationMetaLabel(kind: NotificationKind) {
  if (kind === 'match_drop') return 'Pool A · Orbit Window'
  if (kind === 'pool_b_match') return 'Pool B · Live Orbit'
  return 'Transmissions · New Pulse'
}

export function notificationDefaultCta(kind: NotificationKind, matchId?: string | null) {
  if (kind === 'new_message_batch' && matchId) return `/chat/${matchId}`
  return '/matches'
}
