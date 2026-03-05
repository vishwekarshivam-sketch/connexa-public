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
const mockCreateSignedUrl = vi.fn()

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
      return {}
    }),
  }),
}))

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    storage: {
      from: () => ({
        createSignedUrl: mockCreateSignedUrl,
      }),
    },
  }),
}))

import { POST } from './route'

describe('chat voice playback-url route', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAuthGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockMatchMaybeSingle.mockResolvedValue({ data: { id: 'match-1', user1: 'user-1', user2: 'user-2', pool: 'A', status: 'active' }, error: null })
    mockCreateSignedUrl.mockResolvedValue({
      data: { signedUrl: 'https://play.example' },
      error: null,
    })
  })

  it('creates a playback url for voice notes inside the same match folder', async () => {
    const res = await POST(new Request('http://localhost/api/chat/voice/playback-url', {
      method: 'POST',
      body: JSON.stringify({
        matchId: '11111111-1111-1111-1111-111111111111',
        storagePath: 'match/11111111-1111-1111-1111-111111111111/test.webm',
      }),
      headers: { 'Content-Type': 'application/json' },
    }))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.playbackUrl).toBe('https://play.example')
  })
})
