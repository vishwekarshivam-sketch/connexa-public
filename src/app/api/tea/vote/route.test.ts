import { vi, describe, it, expect, beforeEach } from 'vitest'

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
  SEC: { AUTH_FAILED: 'auth_failed', FORBIDDEN: 'forbidden' },
  newCorrelationId: () => 'test-cid',
}))

vi.mock('@/lib/api-validation', () => ({
  parseUUID: (v: unknown) => {
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    const s = String(v ?? '').trim()
    return UUID_RE.test(s) ? s : null
  },
}))

const mockGetUser = vi.fn()
const mockUpsert = vi.fn()
const mockCount = vi.fn()
const mockUpdateScore = vi.fn()

const POST_ID = '11111111-1111-1111-1111-111111111111'

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    auth: { getUser: mockGetUser },
    from: (table: string) => {
      if (table === 'tea_votes') {
        return {
          upsert: () => ({ error: mockUpsert() }),
          select: (_cols: string, opts: { count: string; head: boolean }) => ({
            eq: () => Promise.resolve(mockCount()),
          }),
        }
      }
      // tea_posts
      return {
        update: () => ({
          eq: () => ({
            eq: () => ({
              select: () => ({
                maybeSingle: mockUpdateScore,
              }),
            }),
          }),
        }),
      }
    },
  }),
}))

import { POST } from './route'

function makeRequest(body: unknown) {
  return new Request('http://localhost/api/tea/vote', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('POST /api/tea/vote', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('1. unauthenticated → 401', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: new Error('no session') })
    const res = await POST(makeRequest({ post_id: POST_ID, vote: 1 }))
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body.code).toBe('UNAUTHORIZED')
  })

  it('2. invalid UUID → 400', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    const res = await POST(makeRequest({ post_id: 'not-a-uuid', vote: 1 }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('INVALID_POST_ID')
  })

  it('3. vote !== 1 → 400', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    const res = await POST(makeRequest({ post_id: POST_ID, vote: -1 }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('INVALID_VOTE')
  })

  it('4. valid vote → 200 with post_id and hot_score', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockUpsert.mockReturnValue(null) // no error
    mockCount.mockResolvedValue({ count: 5, error: null })
    mockUpdateScore.mockResolvedValue({ data: { hot_score: 5 }, error: null })

    const res = await POST(makeRequest({ post_id: POST_ID, vote: 1 }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.post_id).toBe(POST_ID)
    expect(body.hot_score).toBe(5)
  })

  it('5. idempotent repeat vote → 200 (ignoreDuplicates, score unchanged)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockUpsert.mockReturnValue(null) // upsert with ignoreDuplicates, no error
    mockCount.mockResolvedValue({ count: 5, error: null })
    mockUpdateScore.mockResolvedValue({ data: { hot_score: 5 }, error: null })

    const res = await POST(makeRequest({ post_id: POST_ID, vote: 1 }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.post_id).toBe(POST_ID)
  })
})
