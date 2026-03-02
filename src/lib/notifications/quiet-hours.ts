import type { NotificationPreferencesSnapshot } from '@/lib/notifications/types'

function localMinuteOfDay(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date)

  const hour = Number(parts.find((part) => part.type === 'hour')?.value || '0')
  const minute = Number(parts.find((part) => part.type === 'minute')?.value || '0')
  return (hour * 60) + minute
}

export function isWithinQuietHours(preferences: NotificationPreferencesSnapshot, date = new Date()) {
  if (!preferences.quiet_hours_enabled) return false
  const currentMinute = localMinuteOfDay(date, preferences.timezone || 'Asia/Kolkata')
  const start = preferences.quiet_hours_start_minute
  const end = preferences.quiet_hours_end_minute

  if (start === end) return false
  if (start < end) {
    return currentMinute >= start && currentMinute < end
  }

  return currentMinute >= start || currentMinute < end
}

export function nextNotificationWindow(preferences: NotificationPreferencesSnapshot, from = new Date()) {
  if (!isWithinQuietHours(preferences, from)) return from

  let candidate = new Date(from)
  for (let step = 0; step < 96; step += 1) {
    candidate = new Date(candidate.getTime() + (30 * 60 * 1000))
    if (!isWithinQuietHours(preferences, candidate)) {
      return candidate
    }
  }

  return new Date(from.getTime() + (9 * 60 * 60 * 1000))
}
