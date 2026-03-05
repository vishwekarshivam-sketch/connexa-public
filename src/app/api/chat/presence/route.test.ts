import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      async json() { return body },
    }),
  },
}))

const mockAuthGetUser = vi.fn()
const mockMatchMaybeSingle = vi.fn()
const mockPresenceUpsert = vi.fn()
const mockPresenceCount = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    auth: { getUser: mockAuthGetUser },
    from: vi.fn((table: string) => {
      if (table === 'matches') {
        return {
          select: () => ({
            eq: () => ({ maybeSingle: mockMatchMaybeSingle }),
          }),
        }
      }
      if (table === 'chat_live_presence') {
        return {
          upsert: mockPresenceUpsert,
          select: () => ({
            eq: () => ({
              gt: () => ({
                neq: mockPresenceCount,
              }),
            }),
          }),
        }
      }
      return {}
    }),
  }),
}))

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({ storage: { from: vi.fn() } }),
}))

import { POST } from './route'

describe('chat presence route', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAuthGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockMatchMaybeSingle.mockResolvedValue({ data: { id: 'match-1', user1: 'user-1', user2: 'user-2', pool: 'A', status: 'active' }, error: null })
    mockPresenceUpsert.mockResolvedValue({ error: null })
    mockPresenceCount.mockResolvedValue({ count: 1, error: null })
  })

  it('updates presence and returns active peer count', async () => {
    const res = await POST(new Request('http://localhost/api/chat/presence', {
      method: 'POST',
      body: JSON.stringify({ matchId: '11111111-1111-1111-1111-111111111111' }),
      headers: { 'Content-Type': 'application/json' },
    }))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.ok).toBe(true)
    expect(body.activePeerCount).toBe(1)
    expect(mockPresenceUpsert).toHaveBeenCalled()
  })
})
