import { describe, expect, it } from 'vitest'
import { isWithinQuietHours, nextNotificationWindow } from '@/lib/notifications/quiet-hours'
import { DEFAULT_NOTIFICATION_PREFERENCES } from '@/lib/notifications/preferences'

const prefs = {
  user_id: 'user-1',
  ...DEFAULT_NOTIFICATION_PREFERENCES,
}

describe('notification quiet hours', () => {
  it('detects quiet hours in Asia/Kolkata', () => {
    const quietDate = new Date('2026-03-02T18:45:00.000Z')
    expect(isWithinQuietHours(prefs, quietDate)).toBe(true)
  })

  it('pushes the next window outside quiet hours', () => {
    const quietDate = new Date('2026-03-02T18:45:00.000Z')
    const next = nextNotificationWindow(prefs, quietDate)
    expect(next.getTime()).toBeGreaterThan(quietDate.getTime())
    expect(isWithinQuietHours(prefs, next)).toBe(false)
  })
})
