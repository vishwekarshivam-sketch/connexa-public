import type { NotificationPreferencesDto, NotificationPreferencesSnapshot } from '@/lib/notifications/types'

export const DEFAULT_NOTIFICATION_PREFERENCES: Omit<NotificationPreferencesSnapshot, 'user_id'> = {
  in_app_enabled: true,
  push_enabled: false,
  push_match_drop: true,
  push_new_match: true,
  push_messages: true,
  email_match_drop: true,
  email_digest: false,
  quiet_hours_enabled: true,
  quiet_hours_start_minute: 1380,
  quiet_hours_end_minute: 480,
  timezone: 'Asia/Kolkata',
}

export function toPreferencesDto(snapshot: NotificationPreferencesSnapshot): NotificationPreferencesDto {
  return {
    inAppEnabled: snapshot.in_app_enabled,
    pushEnabled: snapshot.push_enabled,
    pushMatchDrop: snapshot.push_match_drop,
    pushNewMatch: snapshot.push_new_match,
    pushMessages: snapshot.push_messages,
    emailMatchDrop: snapshot.email_match_drop,
    emailDigest: snapshot.email_digest,
    quietHoursEnabled: snapshot.quiet_hours_enabled,
    quietHoursStartMinute: snapshot.quiet_hours_start_minute,
    quietHoursEndMinute: snapshot.quiet_hours_end_minute,
    timezone: snapshot.timezone,
  }
}

export function fromPreferencesDto(userId: string, dto: NotificationPreferencesDto): NotificationPreferencesSnapshot {
  return {
    user_id: userId,
    in_app_enabled: dto.inAppEnabled,
    push_enabled: dto.pushEnabled,
    push_match_drop: dto.pushMatchDrop,
    push_new_match: dto.pushNewMatch,
    push_messages: dto.pushMessages,
    email_match_drop: dto.emailMatchDrop,
    email_digest: dto.emailDigest,
    quiet_hours_enabled: dto.quietHoursEnabled,
    quiet_hours_start_minute: dto.quietHoursStartMinute,
    quiet_hours_end_minute: dto.quietHoursEndMinute,
    timezone: dto.timezone,
  }
}

export function ensurePreferenceRow(userId: string, row: Partial<NotificationPreferencesSnapshot> | null | undefined): NotificationPreferencesSnapshot {
  return {
    user_id: userId,
    ...DEFAULT_NOTIFICATION_PREFERENCES,
    ...row,
  }
}

export function channelEnabledForKind(
  preferences: NotificationPreferencesSnapshot,
  kind: 'match_drop' | 'pool_b_match' | 'new_message_batch',
  channel: 'in_app' | 'push' | 'email',
) {
  if (channel === 'in_app') return preferences.in_app_enabled
  if (channel === 'email') return kind === 'match_drop' && preferences.email_match_drop
  if (!preferences.push_enabled) return false
  if (kind === 'match_drop') return preferences.push_match_drop
  if (kind === 'pool_b_match') return preferences.push_new_match
  return preferences.push_messages
}
