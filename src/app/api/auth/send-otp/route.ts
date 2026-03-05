import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { FRESHER_EMAIL_REGEX, lookupAccountStatus } from '@/lib/auth/account-status'
import { log, newCorrelationId, SEC } from '@/lib/logger'
import { getRequestIp, verifyCaptchaToken } from '@/lib/security/hcaptcha'
import { checkRateLimit } from '@/lib/security/rate-limit'
import { isSameOriginRequest } from '@/lib/security/request-guards'

type Lane = 'signup' | 'login'
const OTP_IP_WINDOW_MS = 10 * 60 * 1000
const OTP_EMAIL_WINDOW_MS = 10 * 60 * 1000

function mapOtpError(message: string, lane: Lane) {
  const normalized = message.toLowerCase()

  if (lane === 'login' && (normalized.includes('not found') || normalized.includes('user not found') || normalized.includes('no user'))) {
    return { code: 'USER_NOT_FOUND', message: 'No signal found for this IITB ID. Register first.', status: 404 }
  }

  if (lane === 'signup' && (normalized.includes('already') || normalized.includes('exists'))) {
    return { code: 'USER_EXISTS', message: 'A signal already exists for this IITB ID. Log in instead.', status: 409 }
  }

  if (lane === 'login' && (normalized.includes('confirm your email') || normalized.includes('email not confirmed'))) {
    return { code: 'ACCOUNT_NOT_VERIFIED', message: 'This signal is not verified yet. Register again to receive a fresh pulse.', status: 409 }
  }

  if (normalized.includes('rate limit') || normalized.includes('security purposes')) {
    return { code: 'RATE_LIMITED', message: 'Too many pulse requests. Wait 60 seconds and try again.', status: 429 }
  }

  return { code: 'OTP_SEND_FAILED', message, status: 400 }
}

export async function POST(request: Request) {
  const cid = newCorrelationId()

  try {
    const body = (await request.json()) as {
      email?: string
      lane?: string
      captchaToken?: string
    }

    const normalizedEmail = String(body?.email ?? '').trim().toLowerCase()
    const lane = body?.lane === 'login' || body?.lane === 'signup' ? body.lane : null
    const captchaToken = String(body?.captchaToken ?? '').trim()
    const ip = getRequestIp(request) ?? 'unknown'

    if (!isSameOriginRequest(request)) {
      log.security(SEC.FORBIDDEN, { cid, route: 'auth_send_otp', ip, reason: 'cross_origin' })
      return NextResponse.json({ code: 'FORBIDDEN', message: 'Cross-origin request blocked.' }, { status: 403 })
    }

    if (!lane) {
      return NextResponse.json({ code: 'INVALID_LANE', message: 'Invalid auth lane.' }, { status: 400 })
    }

    if (!FRESHER_EMAIL_REGEX.test(normalizedEmail)) {
      return NextResponse.json({ code: 'INVALID_EMAIL', message: 'Invalid email format.' }, { status: 400 })
    }

    if (!captchaToken) {
      return NextResponse.json({ code: 'CAPTCHA_REQUIRED', message: 'Complete the captcha before requesting a pulse.' }, { status: 400 })
    }

    const ipLimit = checkRateLimit({
      key: `auth:send-otp:ip:${ip}`,
      limit: 8,
      windowMs: OTP_IP_WINDOW_MS,
    })
    if (!ipLimit.ok) {
      log.security(SEC.RATE_LIMITED, { cid, route: 'auth_send_otp', scope: 'ip', ip, retryAfterSec: ipLimit.retryAfterSec })
      return NextResponse.json(
        { code: 'RATE_LIMITED', message: 'Too many pulse requests. Wait a few minutes and try again.' },
        { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSec) } },
      )
    }

    const emailLimit = checkRateLimit({
      key: `auth:send-otp:email:${normalizedEmail}`,
      limit: 3,
      windowMs: OTP_EMAIL_WINDOW_MS,
    })
    if (!emailLimit.ok) {
      log.security(SEC.RATE_LIMITED, { cid, route: 'auth_send_otp', scope: 'email', ip, email: normalizedEmail, retryAfterSec: emailLimit.retryAfterSec })
      return NextResponse.json(
        { code: 'RATE_LIMITED', message: 'Too many pulse requests. Wait a few minutes and try again.' },
        { status: 429, headers: { 'Retry-After': String(emailLimit.retryAfterSec) } },
      )
    }

    const captcha = await verifyCaptchaToken(captchaToken, ip)
    if (!captcha.configured) {
      return NextResponse.json({ code: 'SERVICE_UNAVAILABLE', message: 'Captcha verification unavailable.' }, { status: 503 })
    }

    if (!captcha.success) {
      log.security(SEC.FORBIDDEN, { cid, route: 'auth_send_otp', ip, email: normalizedEmail, reason: 'captcha_failed', details: captcha.errorCodes })
      return NextResponse.json(
        {
          code: 'CAPTCHA_FAILED',
          message: 'Captcha check failed. Try again.',
          details: captcha.errorCodes,
        },
        { status: 403 },
      )
    }

    const accountStatus = await lookupAccountStatus(normalizedEmail)
    if (accountStatus) {
      if (lane === 'signup' && accountStatus.exists && accountStatus.emailConfirmed === true) {
        return NextResponse.json({ code: 'USER_EXISTS', message: 'A signal already exists for this IITB ID. Log in instead.' }, { status: 409 })
      }

      if (lane === 'login' && !accountStatus.exists) {
        return NextResponse.json({ code: 'USER_NOT_FOUND', message: 'No signal found for this IITB ID. Register first.' }, { status: 404 })
      }

      if (lane === 'login' && accountStatus.exists && accountStatus.emailConfirmed === false) {
        return NextResponse.json(
          { code: 'ACCOUNT_NOT_VERIFIED', message: 'This signal is not verified yet. Register again to receive a fresh pulse.' },
          { status: 409 },
        )
      }
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !anonKey) {
      return NextResponse.json({ code: 'SERVICE_UNAVAILABLE', message: 'OTP service unavailable.' }, { status: 503 })
    }

    const client = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { error } = await client.auth.signInWithOtp({
      email: normalizedEmail,
      options: { shouldCreateUser: lane === 'signup' },
    })

    if (error) {
      const mapped = mapOtpError(error.message, lane)
      if (mapped.code === 'RATE_LIMITED') {
        log.security(SEC.RATE_LIMITED, { cid, route: 'auth_send_otp', scope: 'supabase', ip, email: normalizedEmail })
      }
      return NextResponse.json({ code: mapped.code, message: mapped.message }, { status: mapped.status })
    }

    log.info('auth_send_otp_ok', { cid, route: 'auth_send_otp', ip, email: normalizedEmail, lane })
    return NextResponse.json({ ok: true }, { status: 200 })
  } catch (error) {
    log.error('auth_send_otp_failed', error, { cid, route: 'auth_send_otp' })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Unexpected server error.' }, { status: 500 })
  }
}
