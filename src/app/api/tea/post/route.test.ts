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

const mockGetUser = vi.fn()
const mockInsert = vi.fn()
const mockCheckBanned = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    auth: { getUser: mockGetUser },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => Promise.resolve({ data: null, error: null }),
        }),
      }),
      insert: () => ({
        select: () => ({
          single: mockInsert,
        }),
      }),
    }),
  }),
}))

vi.mock('@/lib/moderation/strikes', () => ({
  // Wrap in arrow fn so mockCheckBanned isn't accessed at factory-registration time (TDZ)
  checkUserBanned: (...args: Parameters<typeof mockCheckBanned>) => mockCheckBanned(...args),
}))

import { POST } from './route'

function makeRequest(body: unknown) {
  return new Request('http://localhost/api/tea/post', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('POST /api/tea/post', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('1. unauthenticated → 401', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: new Error('no session') })
    const res = await POST(makeRequest({ content: 'Hello tea', is_anonymous: false }))
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body.code).toBe('UNAUTHORIZED')
  })

  it('2. banned user → 403', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-banned' } }, error: null })
    mockCheckBanned.mockResolvedValue(true)
    const res = await POST(makeRequest({ content: 'Hello tea', is_anonymous: false }))
    expect(res.status).toBe(403)
    const body = await res.json()
    expect(body.code).toBe('BANNED')
  })

  it('3. invalid media_type → 400', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockCheckBanned.mockResolvedValue(false)
    const res = await POST(makeRequest({ content: 'Hello', is_anonymous: false, media_type: 'video' }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('INVALID_MEDIA_TYPE')
  })

  it('4. empty content → 400', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockCheckBanned.mockResolvedValue(false)
    const res = await POST(makeRequest({ content: '  ', is_anonymous: false }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('INVALID_CONTENT')
  })

  it('5. valid post → 201 with created row', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockCheckBanned.mockResolvedValue(false)
    mockInsert.mockResolvedValue({
      data: { id: 'post-uuid', content: 'Hot take', status: 'active', hot_score: 0 },
      error: null,
    })
    const res = await POST(makeRequest({ content: 'Hot take', is_anonymous: false }))
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.id).toBe('post-uuid')
    expect(body.status).toBe('active')
  })
})
