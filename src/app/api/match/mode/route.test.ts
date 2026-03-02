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
const mockUpdate = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    auth: { getUser: mockGetUser },
    from: () => ({
      update: () => ({
        eq: () => ({
          select: () => ({
            single: mockUpdate,
          }),
        }),
      }),
    }),
  }),
}))

import { POST } from './route'

function makeRequest(body: unknown) {
  return new Request('http://localhost/api/match/mode', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('POST /api/match/mode', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('1. unauthenticated → 401', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: new Error('no session') })
    const res = await POST(makeRequest({ match_mode: 'ai', ai_consent: true }))
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body.code).toBe('UNAUTHORIZED')
  })

  it('2. invalid match_mode → 400', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    const res = await POST(makeRequest({ match_mode: 'robot', ai_consent: true }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('INVALID_MATCH_MODE')
  })

  it('3. ai_consent not boolean → 400', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    const res = await POST(makeRequest({ match_mode: 'ai', ai_consent: 'yes' }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('INVALID_AI_CONSENT')
  })

  it('4. valid body → 200 with match_mode and ai_consent', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockUpdate.mockResolvedValue({
      data: { match_mode: 'ai', ai_consent: true },
      error: null,
    })
    const res = await POST(makeRequest({ match_mode: 'ai', ai_consent: true }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.match_mode).toBe('ai')
    expect(body.ai_consent).toBe(true)
  })

  it('5. manual mode with ai_consent false → 200', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockUpdate.mockResolvedValue({
      data: { match_mode: 'manual', ai_consent: false },
      error: null,
    })
    const res = await POST(makeRequest({ match_mode: 'manual', ai_consent: false }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.match_mode).toBe('manual')
  })
})
