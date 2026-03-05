import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'

// next/server mock — must be declared before route import (vitest hoists vi.mock)
vi.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      async json() {
        return body
      },
    }),
  },
}))

vi.mock('@/lib/logger', () => ({
  log: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), security: vi.fn() },
  SEC: { RATE_LIMITED: 'rate_limited', FORBIDDEN: 'forbidden' },
  newCorrelationId: () => 'cid-test',
}))

const mockRpc = vi.fn()
const mockListUsers = vi.fn()
const mockCheckRateLimit = vi.fn()

vi.mock('@/lib/security/hcaptcha', () => ({
  getRequestIp: () => '127.0.0.1',
}))

vi.mock('@/lib/security/rate-limit', () => ({
  checkRateLimit: (...args: Parameters<typeof mockCheckRateLimit>) => mockCheckRateLimit(...args),
}))

vi.mock('@/lib/security/request-guards', () => ({
  isSameOriginRequest: () => true,
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    rpc: mockRpc,
    auth: {
      admin: {
        listUsers: mockListUsers,
      },
    },
  }),
}))

import { POST } from './route'

const VALID_EMAIL = '25b0001@iitb.ac.in'
const INVALID_EMAIL = 'bad@gmail.com'

function makeRequest(email: string) {
  return new Request('http://localhost/api/auth/user-exists', {
    method: 'POST',
    body: JSON.stringify({ email }),
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('POST /api/auth/user-exists', () => {
  let savedEnv: Record<string, string | undefined>

  beforeEach(() => {
    savedEnv = {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    }
    vi.clearAllMocks()
    mockCheckRateLimit.mockReturnValue({ ok: true, remaining: 1, retryAfterSec: 60 })
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'
  })

  afterEach(() => {
    for (const [key, val] of Object.entries(savedEnv)) {
      if (val === undefined) delete process.env[key]
      else process.env[key] = val
    }
  })

  it('1. invalid email → 400, code: INVALID_EMAIL', async () => {
    const res = await POST(makeRequest(INVALID_EMAIL))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('INVALID_EMAIL')
  })

  it('2. missing NEXT_PUBLIC_SUPABASE_URL → 503, code: SERVICE_UNAVAILABLE', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    const res = await POST(makeRequest(VALID_EMAIL))
    expect(res.status).toBe(503)
    const body = await res.json()
    expect(body.code).toBe('SERVICE_UNAVAILABLE')
  })

  it('3. RPC returns confirmed user → 200, exists: true, emailConfirmed: true', async () => {
    mockRpc.mockResolvedValue({
      data: [{ user_exists: true, email_confirmed: true }],
      error: null,
    })
    const res = await POST(makeRequest(VALID_EMAIL))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.exists).toBe(true)
    expect(body.emailConfirmed).toBe(true)
    expect(body.otpAlreadySent).toBe(false)
  })

  it('4. RPC returns unconfirmed user → 200, exists: true, emailConfirmed: false', async () => {
    mockRpc.mockResolvedValue({
      data: [{ user_exists: true, email_confirmed: false }],
      error: null,
    })
    const res = await POST(makeRequest(VALID_EMAIL))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.exists).toBe(true)
    expect(body.emailConfirmed).toBe(false)
    expect(body.otpAlreadySent).toBe(false)
  })

  it('5. RPC returns no user → 200, exists: false, emailConfirmed: false', async () => {
    mockRpc.mockResolvedValue({
      data: [{ user_exists: false, email_confirmed: false }],
      error: null,
    })
    const res = await POST(makeRequest(VALID_EMAIL))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.exists).toBe(false)
    expect(body.emailConfirmed).toBe(false)
    expect(body.otpAlreadySent).toBe(false)
  })

  it('6. all RPC paths fail → 503, code: LOOKUP_FAILED', async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: 'rpc error' } })
    mockListUsers.mockResolvedValue({ data: null, error: { message: 'admin error' } })
    const res = await POST(makeRequest(VALID_EMAIL))
    expect(res.status).toBe(503)
    const body = await res.json()
    expect(body.code).toBe('LOOKUP_FAILED')
  })
})
