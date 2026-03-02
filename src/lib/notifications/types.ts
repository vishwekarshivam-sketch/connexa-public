export type NotificationKind = 'match_drop' | 'pool_b_match' | 'new_message_batch'
export type NotificationEventKind = 'match_drop' | 'pool_b_match' | 'new_message'
export type NotificationChannel = 'in_app' | 'push' | 'email'
export type NotificationState = 'queued' | 'suppressed' | 'sent' | 'failed' | 'read'

export type NotificationPreferencesSnapshot = {
  user_id: string
  in_app_enabled: boolean
  push_enabled: boolean
  push_match_drop: boolean
  push_new_match: boolean
  push_messages: boolean
  email_match_drop: boolean
  email_digest: boolean
  quiet_hours_enabled: boolean
  quiet_hours_start_minute: number
  quiet_hours_end_minute: number
  timezone: string
}

export type NotificationEnvelope = {
  kind: NotificationKind
  recipientUserId: string
  actorUserId?: string | null
  matchId?: string | null
  messageId?: number | null
  title: string
  body: string
  ctaHref?: string | null
  payload?: Record<string, unknown>
  dedupeKey: string
  batchKey?: string | null
  channels: NotificationChannel[]
  scheduledFor?: string | Date
}

export type NotificationFeedItemDto = {
  id: string
  kind: NotificationKind
  title: string
  body: string
  ctaHref: string | null
  state: 'unread' | 'read'
  createdAt: string
  sentAt: string | null
  actor?: {
    id: string
    name: string
    photo: string | null
  }
  metaLabel: string
}

export type NotificationFeedResponse = {
  items: NotificationFeedItemDto[]
  unreadCount: number
}

export type NotificationPreferencesDto = {
  inAppEnabled: boolean
  pushEnabled: boolean
  pushMatchDrop: boolean
  pushNewMatch: boolean
  pushMessages: boolean
  emailMatchDrop: boolean
  emailDigest: boolean
  quietHoursEnabled: boolean
  quietHoursStartMinute: number
  quietHoursEndMinute: number
  timezone: string
}

export type RegisterNotificationDeviceDto = {
  platform: 'web' | 'ios' | 'android'
  provider: 'adapter'
  pushToken: string
}

export type PushAdapterResult = {
  ok: boolean
  code: string
  retryable: boolean
  providerMessageId?: string
}

export type NotificationEventRow = {
  id: number
  event_kind: NotificationEventKind
  recipient_user_id: string
  actor_user_id: string | null
  match_id: string | null
  message_id: number | null
  payload: Record<string, unknown> | null
  available_at: string
  status: 'pending' | 'processing' | 'processed' | 'failed' | 'cancelled'
  attempts: number
  last_error: string | null
  created_at: string
}

export type NotificationRow = {
  id: string
  user_id: string
  kind: NotificationKind
  channel: NotificationChannel
  state: NotificationState
  title: string
  body: string
  cta_href: string | null
  actor_user_id: string | null
  match_id: string | null
  message_id: number | null
  dedupe_key: string
  batch_key: string | null
  scheduled_for: string
  sent_at: string | null
  read_at: string | null
  error_code?: string | null
  error_message?: string | null
  payload: Record<string, unknown> | null
  created_at: string
  updated_at?: string
}
