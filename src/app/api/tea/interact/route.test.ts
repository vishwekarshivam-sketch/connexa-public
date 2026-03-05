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
  newCorrelationId: () => 'test-cid',
}))

const UUID = '11111111-1111-1111-1111-111111111111'
const USER = '22222222-2222-2222-2222-222222222222'

type Eclipse = { post_id: string; user_id: string }
type Know = { post_id: string; user_id: string }
type Resonance = { post_id: string; user_id: string; tone: 'gold' | 'aqua' | 'rose' | 'lavender' | 'sage' }

let eclipses: Eclipse[] = []
let knows: Know[] = []
let resonanceVotes: Resonance[] = []
const mockGetUser = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    auth: { getUser: mockGetUser },
    from: (table: string) => {
      if (table === 'tea_eclipses') {
        return {
          select: (cols: string, opts?: { count?: string; head?: boolean }) => {
            if (opts?.head) {
              return {
                eq: async (_field: string, postId: string) => ({
                  count: eclipses.filter((row) => row.post_id === postId).length,
                  error: null,
                }),
              }
            }
            return {
              eq: (_fieldA: string, postId: string) => ({
                eq: (_fieldB: string, userId: string) => ({
                  maybeSingle: async () => {
                    const row = eclipses.find((item) => item.post_id === postId && item.user_id === userId) ?? null
                    return { data: row, error: null }
                  },
                }),
              }),
            }
          },
          insert: async (row: Eclipse) => {
            eclipses.push(row)
            return { error: null }
          },
          delete: () => ({
            eq: (_fieldA: string, postId: string) => ({
              eq: (_fieldB: string, userId: string) => {
                eclipses = eclipses.filter((item) => !(item.post_id === postId && item.user_id === userId))
                return Promise.resolve({ error: null })
              },
            }),
          }),
        }
      }

      if (table === 'tea_knows') {
        return {
          upsert: async (row: Know) => {
            if (!knows.some((item) => item.post_id === row.post_id && item.user_id === row.user_id)) {
              knows.push(row)
            }
            return { error: null }
          },
          select: (_cols: string, opts: { count: string; head: boolean }) => {
            if (opts.head) {
              return {
                eq: async (_field: string, postId: string) => ({
                  count: knows.filter((row) => row.post_id === postId).length,
                  error: null,
                }),
              }
            }
            return { eq: () => Promise.resolve({ data: [], error: null }) }
          },
        }
      }

      return {
        upsert: async (row: Resonance) => {
          resonanceVotes = resonanceVotes.filter((item) => !(item.post_id === row.post_id && item.user_id === row.user_id))
          resonanceVotes.push(row)
          return { error: null }
        },
        select: () => ({
          eq: async (_field: string, postId: string) => ({
            data: resonanceVotes.filter((row) => row.post_id === postId).map((row) => ({ tone: row.tone })),
            error: null,
          }),
        }),
      }
    },
  }),
}))

import { POST } from './route'

function makeRequest(body: unknown) {
  return new Request('http://localhost/api/tea/interact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/tea/interact', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    eclipses = []
    knows = []
    resonanceVotes = []
  })

  it('1. unauthenticated -> 401', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: new Error('no session') })
    const res = await POST(makeRequest({ post_id: UUID, action: 'know' }))
    expect(res.status).toBe(401)
  })

  it('2. invalid action -> 400', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: USER } }, error: null })
    const res = await POST(makeRequest({ post_id: UUID, action: 'invalid' }))
    expect(res.status).toBe(400)
  })

  it('3. eclipse toggles on and off', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: USER } }, error: null })

    const first = await POST(makeRequest({ post_id: UUID, action: 'eclipse' }))
    const firstBody = await first.json()
    expect(first.status).toBe(200)
    expect(firstBody.eclipsed).toBe(true)
    expect(firstBody.eclipse_count).toBe(1)

    const second = await POST(makeRequest({ post_id: UUID, action: 'eclipse' }))
    const secondBody = await second.json()
    expect(second.status).toBe(200)
    expect(secondBody.eclipsed).toBe(false)
    expect(secondBody.eclipse_count).toBe(0)
  })

  it('4. know is idempotent and returns count', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: USER } }, error: null })

    const first = await POST(makeRequest({ post_id: UUID, action: 'know' }))
    const firstBody = await first.json()
    expect(first.status).toBe(200)
    expect(firstBody.known).toBe(true)
    expect(firstBody.know_count).toBe(1)

    const second = await POST(makeRequest({ post_id: UUID, action: 'know' }))
    const secondBody = await second.json()
    expect(second.status).toBe(200)
    expect(secondBody.know_count).toBe(1)
  })

  it('5. react upserts tone and returns normalized resonance', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: USER } }, error: null })

    const res = await POST(makeRequest({ post_id: UUID, action: 'react', tone: 'gold' }))
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.tone).toBe('gold')
    expect(body.resonance.gold).toBe(100)
  })
})
