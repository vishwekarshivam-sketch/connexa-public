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
const mockGetFeed = vi.fn()
const mockMarkRead = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    auth: { getUser: mockGetUser },
  }),
}))

vi.mock('@/lib/notifications/service', () => ({
  getNotificationFeed: (...args: unknown[]) => mockGetFeed(...args),
  markNotificationsRead: (...args: unknown[]) => mockMarkRead(...args),
}))

import { GET, PATCH } from './route'

describe('notifications route', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockGetFeed.mockResolvedValue({
      items: [{ id: 'n1', kind: 'match_drop', title: 'Weekend match', body: 'Ready', ctaHref: '/matches', state: 'unread', createdAt: new Date().toISOString(), sentAt: null, metaLabel: 'Pool A · Match Drop' }],
      unreadCount: 1,
    })
    mockMarkRead.mockResolvedValue(undefined)
  })

  it('returns the authenticated feed', async () => {
    const res = await GET(new Request('http://localhost/api/notifications?limit=5&state=unread'))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.unreadCount).toBe(1)
    expect(mockGetFeed).toHaveBeenCalledWith('user-1', 5, 'unread')
  })

  it('marks notifications as read and returns the refreshed feed', async () => {
    const res = await PATCH(new Request('http://localhost/api/notifications', {
      method: 'PATCH',
      body: JSON.stringify({ notificationIds: ['n1'] }),
      headers: { 'Content-Type': 'application/json' },
    }))

    expect(res.status).toBe(200)
    expect(mockMarkRead).toHaveBeenCalledWith('user-1', ['n1'], false)
    expect(mockGetFeed).toHaveBeenCalledWith('user-1', 20, 'all')
  })
})
