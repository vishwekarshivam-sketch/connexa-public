import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      async json() { return body },
    }),
  },
}))

vi.mock('@/lib/logger', () => ({
  log: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), security: vi.fn() },
  SEC: { AUTH_FAILED: 'auth_failed' },
  newCorrelationId: () => 'cid-test',
}))

const mockGetUser = vi.fn()
const mockSnapshot = vi.fn()
const mockSave = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    auth: { getUser: mockGetUser },
  }),
}))

vi.mock('@/lib/notifications/service', () => ({
  getNotificationPreferences: (...args: unknown[]) => mockSnapshot(...args),
  saveNotificationPreferences: (...args: unknown[]) => mockSave(...args),
}))

vi.mock('@/lib/notifications/preferences', () => ({
  toPreferencesDto: (snapshot: any) => ({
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
  }),
}))

import { GET, PUT } from './route'

describe('notification preferences route', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockSnapshot.mockResolvedValue({
      user_id: 'user-1',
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
    })
    mockSave.mockResolvedValue({
      inAppEnabled: true,
      pushEnabled: true,
      pushMatchDrop: true,
      pushNewMatch: true,
      pushMessages: true,
      emailMatchDrop: true,
      emailDigest: false,
      quietHoursEnabled: true,
      quietHoursStartMinute: 1380,
      quietHoursEndMinute: 480,
      timezone: 'Asia/Kolkata',
    })
  })

  it('returns the current preferences', async () => {
    const res = await GET()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.pushEnabled).toBe(false)
  })

  it('saves preferences for the current user', async () => {
    const payload = {
      inAppEnabled: true,
      pushEnabled: true,
      pushMatchDrop: true,
      pushNewMatch: true,
      pushMessages: false,
      emailMatchDrop: true,
      emailDigest: false,
      quietHoursEnabled: true,
      quietHoursStartMinute: 1380,
      quietHoursEndMinute: 480,
      timezone: 'Asia/Kolkata',
    }

    const res = await PUT(new Request('http://localhost/api/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json' },
    }))
    expect(res.status).toBe(200)
    expect(mockSave).toHaveBeenCalledWith('user-1', payload)
  })
})
