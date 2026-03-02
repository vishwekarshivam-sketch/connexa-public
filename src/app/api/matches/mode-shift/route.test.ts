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
const mockMatchLookup = vi.fn()
const mockInsertShift = vi.fn()
const mockUpdateShift = vi.fn()
const mockUpdateMatch = vi.fn()

const MATCH_ID = '22222222-2222-2222-2222-222222222222'
const USER_1 = 'user-one-uuid-000000000000000001'
const USER_2 = 'user-two-uuid-000000000000000002'

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    auth: { getUser: mockGetUser },
    from: (table: string) => {
      if (table === 'matches') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: mockMatchLookup,
            }),
          }),
          update: () => ({
            eq: () => ({ error: null }),
          }),
        }
      }
      if (table === 'conversation_mode_shifts') {
        return {
          insert: () => ({
            select: () => ({
              single: mockInsertShift,
            }),
          }),
          update: () => ({
            eq: () => ({
              eq: () => ({
                select: () => ({
                  maybeSingle: mockUpdateShift,
                }),
              }),
            }),
          }),
        }
      }
      return {}
    },
  }),
}))

import { POST } from './route'

function makeRequest(body: unknown) {
  return new Request('http://localhost/api/matches/mode-shift', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('POST /api/matches/mode-shift', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('1. unauthenticated → 401', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: new Error('no session') })
    const res = await POST(makeRequest({ match_id: MATCH_ID, target_mode: 'friendship', action: 'request' }))
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body.code).toBe('UNAUTHORIZED')
  })

  it('2. non-participant → 403', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'outsider-uuid' } }, error: null })
    mockMatchLookup.mockResolvedValue({
      data: { id: MATCH_ID, user1: USER_1, user2: USER_2 },
      error: null,
    })
    const res = await POST(makeRequest({ match_id: MATCH_ID, target_mode: 'dating', action: 'request' }))
    expect(res.status).toBe(403)
    const body = await res.json()
    expect(body.code).toBe('FORBIDDEN')
  })

  it('3. invalid action → 400', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: USER_1 } }, error: null })
    const res = await POST(makeRequest({ match_id: MATCH_ID, target_mode: 'dating', action: 'approve' }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('INVALID_ACTION')
  })

  it('4. valid request → 201 with shift row', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: USER_1 } }, error: null })
    mockMatchLookup.mockResolvedValue({
      data: { id: MATCH_ID, user1: USER_1, user2: USER_2 },
      error: null,
    })
    mockInsertShift.mockResolvedValue({
      data: { id: 'shift-uuid', match_id: MATCH_ID, status: 'requested', to_mode: 'friendship' },
      error: null,
    })
    const res = await POST(makeRequest({ match_id: MATCH_ID, target_mode: 'friendship', action: 'request' }))
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.status).toBe('requested')
    expect(body.to_mode).toBe('friendship')
  })

  it('5. duplicate request → 409', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: USER_1 } }, error: null })
    mockMatchLookup.mockResolvedValue({
      data: { id: MATCH_ID, user1: USER_1, user2: USER_2 },
      error: null,
    })
    mockInsertShift.mockResolvedValue({
      data: null,
      error: { code: '23505', message: 'duplicate key' },
    })
    const res = await POST(makeRequest({ match_id: MATCH_ID, target_mode: 'friendship', action: 'request' }))
    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.code).toBe('DUPLICATE_REQUEST')
  })

  it('6. accept by other participant → 200', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: USER_2 } }, error: null })
    mockMatchLookup.mockResolvedValue({
      data: { id: MATCH_ID, user1: USER_1, user2: USER_2 },
      error: null,
    })
    mockUpdateShift.mockResolvedValue({
      data: { id: 'shift-uuid', match_id: MATCH_ID, status: 'accepted', to_mode: 'friendship' },
      error: null,
    })
    const res = await POST(makeRequest({ match_id: MATCH_ID, target_mode: 'friendship', action: 'accept' }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('accepted')
  })
})
