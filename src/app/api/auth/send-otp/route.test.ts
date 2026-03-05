import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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

const mockSignInWithOtp = vi.fn()
const mockVerifyCaptchaToken = vi.fn()
const mockLookupAccountStatus = vi.fn()
const mockCheckRateLimit = vi.fn()

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: {
      signInWithOtp: mockSignInWithOtp,
    },
  }),
}))

vi.mock('@/lib/security/hcaptcha', () => ({
  getRequestIp: () => '127.0.0.1',
  verifyCaptchaToken: (...args: Parameters<typeof mockVerifyCaptchaToken>) => mockVerifyCaptchaToken(...args),
}))

vi.mock('@/lib/security/rate-limit', () => ({
  checkRateLimit: (...args: Parameters<typeof mockCheckRateLimit>) => mockCheckRateLimit(...args),
}))

vi.mock('@/lib/security/request-guards', () => ({
  isSameOriginRequest: () => true,
}))

vi.mock('@/lib/auth/account-status', () => ({
  FRESHER_EMAIL_REGEX: /^25b[0-9]{4}@iitb\.ac\.in$/,
  lookupAccountStatus: (...args: Parameters<typeof mockLookupAccountStatus>) => mockLookupAccountStatus(...args),
}))

import { POST } from './route'

function makeRequest(body: unknown) {
  return new Request('http://localhost/api/auth/send-otp', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('POST /api/auth/send-otp', () => {
  let savedEnv: Record<string, string | undefined>

  beforeEach(() => {
    savedEnv = {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    }
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key'
    vi.clearAllMocks()
    mockCheckRateLimit.mockReturnValue({ ok: true, remaining: 1, retryAfterSec: 60 })
  })

  afterEach(() => {
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })

  it('1. missing captcha token -> 400', async () => {
    const res = await POST(makeRequest({ email: '25b0001@iitb.ac.in', lane: 'signup' }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('CAPTCHA_REQUIRED')
  })

  it('2. failed captcha -> 403', async () => {
    mockVerifyCaptchaToken.mockResolvedValue({
      configured: true,
      success: false,
      errorCodes: ['invalid-input-response'],
    })

    const res = await POST(makeRequest({ email: '25b0001@iitb.ac.in', lane: 'signup', captchaToken: 'bad-token' }))
    expect(res.status).toBe(403)
    const body = await res.json()
    expect(body.code).toBe('CAPTCHA_FAILED')
  })

  it('3. valid signup sends otp -> 200', async () => {
    mockVerifyCaptchaToken.mockResolvedValue({
      configured: true,
      success: true,
      errorCodes: [],
    })
    mockLookupAccountStatus.mockResolvedValue({ exists: false, emailConfirmed: false })
    mockSignInWithOtp.mockResolvedValue({ error: null })

    const res = await POST(makeRequest({ email: '25b0001@iitb.ac.in', lane: 'signup', captchaToken: 'good-token' }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.ok).toBe(true)
    expect(mockSignInWithOtp).toHaveBeenCalledWith({
      email: '25b0001@iitb.ac.in',
      options: { shouldCreateUser: true },
    })
  })
})
