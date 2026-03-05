import { NextResponse } from 'next/server'
import { FRESHER_EMAIL_REGEX, lookupAccountStatus } from '@/lib/auth/account-status'
import { log, newCorrelationId, SEC } from '@/lib/logger'
import { getRequestIp } from '@/lib/security/hcaptcha'
import { checkRateLimit } from '@/lib/security/rate-limit'
import { isSameOriginRequest } from '@/lib/security/request-guards'

const LOOKUP_IP_WINDOW_MS = 10 * 60 * 1000
const LOOKUP_EMAIL_WINDOW_MS = 60 * 1000

export async function POST(request: Request) {
  const cid = newCorrelationId()

  try {
    const body = (await request.json()) as { email?: string }
    const normalizedEmail = String(body?.email ?? '').trim().toLowerCase()
    const ip = getRequestIp(request) ?? 'unknown'

    if (!isSameOriginRequest(request)) {
      log.security(SEC.FORBIDDEN, { cid, route: 'auth_user_exists', ip, reason: 'cross_origin' })
      return NextResponse.json({ code: 'FORBIDDEN', message: 'Cross-origin request blocked.' }, { status: 403 })
    }

    if (!FRESHER_EMAIL_REGEX.test(normalizedEmail)) {
      return NextResponse.json({ code: 'INVALID_EMAIL', message: 'Invalid email format.' }, { status: 400 })
    }

    const ipLimit = checkRateLimit({
      key: `auth:user-exists:ip:${ip}`,
      limit: 20,
      windowMs: LOOKUP_IP_WINDOW_MS,
    })
    if (!ipLimit.ok) {
      log.security(SEC.RATE_LIMITED, { cid, route: 'auth_user_exists', scope: 'ip', ip, retryAfterSec: ipLimit.retryAfterSec })
      return NextResponse.json(
        { code: 'RATE_LIMITED', message: 'Too many account lookups. Please wait and try again.' },
        { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSec) } },
      )
    }

    const emailLimit = checkRateLimit({
      key: `auth:user-exists:email:${normalizedEmail}`,
      limit: 6,
      windowMs: LOOKUP_EMAIL_WINDOW_MS,
    })
    if (!emailLimit.ok) {
      log.security(SEC.RATE_LIMITED, { cid, route: 'auth_user_exists', scope: 'email', ip, email: normalizedEmail, retryAfterSec: emailLimit.retryAfterSec })
      return NextResponse.json(
        { code: 'RATE_LIMITED', message: 'Too many account lookups. Please wait and try again.' },
        { status: 429, headers: { 'Retry-After': String(emailLimit.retryAfterSec) } },
      )
    }

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && !process.env.SUPABASE_SERVICE_ROLE_KEY)) {
      return NextResponse.json({ code: 'SERVICE_UNAVAILABLE', message: 'Account lookup unavailable.' }, { status: 503 })
    }

    const accountStatus = await lookupAccountStatus(normalizedEmail)
    if (accountStatus !== null) {
      log.info('auth_user_exists_ok', { cid, route: 'auth_user_exists', ip, email: normalizedEmail, exists: accountStatus.exists })
      return NextResponse.json({ ...accountStatus, otpAlreadySent: false }, { status: 200 })
    }

    return NextResponse.json({ code: 'LOOKUP_FAILED', message: 'Could not determine account status.' }, { status: 503 })
  } catch (err) {
    log.error('auth_user_exists_failed', err, { cid, route: 'auth_user_exists' })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Unexpected server error.' }, { status: 500 })
  }
}
