'use client'

import { useEffect, useRef, useState, type TouchEvent, type WheelEvent } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

type Lane = 'signup' | 'login'
type Step = 'forms' | 'otp'
const ERR_USER_EXISTS = 'USER ALREADY EXISTS, KINDLY LOG IN'
const ERR_USER_NOT_FOUND = 'USER NOT REGISTERED, KINDLY SIGN UP FIRST'
const ERR_ACCOUNT_NOT_VERIFIED = 'ACCOUNT NOT VERIFIED. PLEASE REGISTER AND COMPLETE OTP FIRST'

const CAROUSEL_SLIDES = [
  {
    src: '/bombay-campus-pics/boat-house.webp',
    alt: 'Boat House',
    caption: 'Your next date might start right here',
  },
  {
    src: '/bombay-campus-pics/h1.webp',
    alt: 'Hostel 1',
    caption: 'Some of the best conversations happen after class',
  },
  {
    src: '/bombay-campus-pics/happy-prince.webp',
    alt: 'Happy Prince',
    caption: 'Find the one who makes this campus feel different',
  },
  {
    src: '/bombay-campus-pics/boat-house-2.webp',
    alt: 'Powai Lake',
    caption: 'Every sunset here holds a thousand untold stories',
  },
]

const HEADLINES: Record<Lane, Record<Step, string>> = {
  login:  { forms: 'Welcome back.',                      otp: 'Check your inbox.' },
  signup: { forms: 'The only place for IITB hearts.',    otp: 'Almost in.' },
}

const HEADLINES_ITALIC: Record<Lane, Record<Step, string>> = {
  login:  { forms: 'back.',    otp: 'inbox.' },
  signup: { forms: 'IITB',     otp: 'in.' },
}

const SUBS: Record<Lane, Record<Step, string>> = {
  login:  { forms: 'Sign in with your institute credentials.', otp: 'Enter the OTP sent to your IITB email.' },
  signup: { forms: 'Register for the only dating app built for campus insiders.', otp: 'One step away from finding your person.' },
}

export default function LoginPage() {
  const [signupEmail, setSignupEmail]   = useState('')
  const [loginEmail, setLoginEmail]     = useState('')
  const [otpEmail, setOtpEmail]         = useState('')
  const [otp, setOtp]                   = useState('')
  const [otpLane, setOtpLane]           = useState<Lane>('signup')
  const [step, setStep]                 = useState<Step>('forms')
  const [lane, setLane]                 = useState<Lane>('signup')
  const [loading, setLoading]           = useState(true)
  const [sending, setSending]           = useState(false)
  const [error, setError]               = useState('')
  const [shake, setShake]               = useState(false)
  const [motionOffset, setMotionOffset] = useState(0)
  const touchYRef = useRef<number | null>(null)

  // Carousel
  const [slideIndex, setSlideIndex]     = useState(0)
  const [captionVisible, setCaptionVisible] = useState(true)
  const slideTimer = useRef<ReturnType<typeof setInterval> | null>(null)

  // Resend timer
  const [resendTimer, setResendTimer]   = useState(30)
  const [canResend, setCanResend]       = useState(false)
  const resendInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  const supabase = createClient()
  const router   = useRouter()

  // ── Session check ──
  useEffect(() => {
    const loadSession = async () => {
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
        if (sessionError || !sessionData.session) {
          setLoading(false)
          return
        }

        // Validate the user against Supabase Auth. A deleted user can leave a stale local session.
        const { data: userData, error: userError } = await supabase.auth.getUser()
        if (userError || !userData.user) {
          await supabase.auth.signOut()
          setLoading(false)
          return
        }

        const redirected = await checkProfileAndRedirect(userData.user.id)
        if (!redirected) {
          setLoading(false)
        }
      } catch {
        await supabase.auth.signOut()
        setLoading(false)
      }
    }

    loadSession()
  }, [])

  // ── Carousel ──
  useEffect(() => {
    slideTimer.current = setInterval(() => {
      setCaptionVisible(false)
      setTimeout(() => {
        setSlideIndex(i => (i + 1) % CAROUSEL_SLIDES.length)
        setCaptionVisible(true)
      }, 700)
    }, 5000)
    return () => { if (slideTimer.current) clearInterval(slideTimer.current) }
  }, [])

  // ── Resend countdown ──
  function startResendTimer() {
    setResendTimer(30)
    setCanResend(false)
    if (resendInterval.current) clearInterval(resendInterval.current)
    resendInterval.current = setInterval(() => {
      setResendTimer(t => {
        if (t <= 1) {
          clearInterval(resendInterval.current!)
          setCanResend(true)
          return 0
        }
        return t - 1
      })
    }, 1000)
  }

  async function checkProfileAndRedirect(userId: string): Promise<boolean> {
    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, onboarding_completed')
        .eq('id', userId)
        .maybeSingle()

      if (profileError) {
        return false
      }

      if (profile?.onboarding_completed) {
        router.replace('/discover')
      } else {
        router.replace('/onboarding/photos')
      }

      return true
    } catch {
      return false
    }
  }

  function normalizePrefix(raw: string): string {
    return raw.trim().toLowerCase().replace(/@iitb\.ac\.in$/, '')
  }

  function sanitizePrefix(value: string) {
    return value.toLowerCase().replace(/@.*$/, '').replace(/[^a-z0-9]/g, '').slice(0, 7)
  }

  function triggerShake() {
    setShake(true)
    setTimeout(() => setShake(false), 400)
  }

  async function resolveAccountExistence(email: string): Promise<{
    exists: boolean | null
    emailConfirmed: boolean | null
    otpAlreadySent: boolean
    error?: string
  }> {
    try {
      const existenceResponse = await fetch('/api/auth/user-exists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      if (existenceResponse.ok) {
        const payload = await existenceResponse.json().catch(() => null)
        if (typeof payload?.exists === 'boolean') {
          return {
            exists: payload.exists,
            emailConfirmed: typeof payload?.emailConfirmed === 'boolean' ? payload.emailConfirmed : null,
            otpAlreadySent: Boolean(payload?.otpAlreadySent),
            error: typeof payload?.error === 'string' ? payload.error : undefined,
          }
        }

        if (payload?.exists === null && typeof payload?.error === 'string') {
          return {
            exists: null,
            emailConfirmed: null,
            otpAlreadySent: false,
            error: payload.error,
          }
        }
      }
    } catch {}

    return { exists: null, emailConfirmed: null, otpAlreadySent: false }
  }

  async function sendOTP(rawEmail: string, selectedLane: Lane) {
    if (sending) return
    // Strict auth state machine:
    // 1) Register + existing user => block with "USER ALREADY EXISTS, KINDLY LOG IN"
    // 2) Login + non-existing user => block with "USER NOT FOUND, KINDLY SIGN UP FIRST"
    // 3) Register + new user => send OTP
    // 4) Login + existing user => send OTP
    setError('')
    const emailPrefix = normalizePrefix(rawEmail)
    if (!/^25b[0-9]{4}$/.test(emailPrefix)) {
      setError('Only freshers can login: use 25Bxxxx@iitb.ac.in')
      triggerShake()
      return
    }

    setLane(selectedLane)
    setOtpEmail(emailPrefix)
    setOtpLane(selectedLane)
    setSending(true)
    const fullEmail = `${emailPrefix}@iitb.ac.in`

    const existence = await resolveAccountExistence(fullEmail)

    // If there's a hard error (like rate limit), stop here.
    if (existence.error && (existence.error.toLowerCase().includes('rate limit') || existence.error.toLowerCase().includes('security'))) {
      setError(existence.error)
      triggerShake()
      setSending(false)
      return
    }

    // If we definitely know account existence, enforce lane logic.
    if (existence.exists !== null) {
      const exists = existence.exists

      if (selectedLane === 'signup' && exists && existence.emailConfirmed === true) {
        setError(ERR_USER_EXISTS)
        triggerShake()
        setSending(false)
        return
      }

      if (selectedLane === 'login' && !exists) {
        setError(ERR_USER_NOT_FOUND)
        triggerShake()
        setSending(false)
        return
      }

      if (selectedLane === 'login' && exists && existence.emailConfirmed === false) {
        setError(ERR_ACCOUNT_NOT_VERIFIED)
        triggerShake()
        setSending(false)
        return
      }

      if (selectedLane === 'login' && exists && existence.otpAlreadySent) {
        setStep('otp')
        startResendTimer()
        setSending(false)
        return
      }
    }

    // Proceed with actual OTP request.
    const { error: authError } = await supabase.auth.signInWithOtp({
  email: fullEmail,
  options: {
    shouldCreateUser: selectedLane === 'signup',
    // No emailRedirectTo = forces 6-digit OTP ✅
  },
})

    if (authError) {
      const message = authError.message.toLowerCase()
      if (selectedLane === 'login' && (message.includes('not found') || message.includes('user not found') || message.includes('no user'))) {
        setError(ERR_USER_NOT_FOUND)
      } else if (selectedLane === 'signup' && (message.includes('already') || message.includes('exists'))) {
        setError(ERR_USER_EXISTS)
      } else if (message.includes('rate limit') || message.includes('security purposes')) {
        setError('Too many OTP requests. Wait 60 seconds and try again.')
      } else if (selectedLane === 'login' && (message.includes('verify account status') || message.includes('account status'))) {
        setError(ERR_USER_NOT_FOUND)
      } else if (selectedLane === 'login' && (message.includes('confirm your email') || message.includes('email not confirmed'))) {
        setError(ERR_ACCOUNT_NOT_VERIFIED)
      } else {
        setError(authError.message)
      }
      triggerShake()
    } else {
      setStep('otp')
      setOtp('')
      startResendTimer()
    }
    setSending(false)
  }

  async function verifyOTP() {
    if (sending) return
    setError('')
    if (otp.length !== 6) {
      setError('Please enter the 6-digit code.')
      triggerShake()
      return
    }

    setSending(true)
    const emailPrefix = normalizePrefix(otpEmail)
    const email = `${emailPrefix}@iitb.ac.in`

    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: otpLane === 'signup' ? 'signup' : 'magiclink',
    })

    if (verifyError) {
      const lower = verifyError.message.toLowerCase()
      const clearlyExpired =
        lower.includes('expired') &&
        !lower.includes('invalid') &&
        !lower.includes('incorrect') &&
        !lower.includes('wrong')
      setError(clearlyExpired ? 'OTP expired. Please request a new one.' : 'Wrong OTP entered.')
      triggerShake()
      setSending(false)
      return
    }

    if (!data.user) {
      setError('Login failed. Please request OTP again.')
      setSending(false)
      return
    }

    const redirected = await checkProfileAndRedirect(data.user.id)
    if (!redirected) {
      setError('Unable to finish sign-in right now. Please try again.')
      setSending(false)
      return
    }
  }

  // ── Loading screen ──
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#1a1510' }}>
        <span style={{
          fontFamily: "'Playfair Display', Georgia, serif",
          fontSize: '2.5rem',
          fontWeight: 400,
          color: '#F5F0E8',
          letterSpacing: '0.01em',
        }}>
          connexa
        </span>
      </div>
    )
  }

  const currentEmail = lane === 'signup' ? signupEmail : loginEmail
  const isFormsStep  = step === 'forms'
  const pip1Done     = step === 'otp'
  const promptLift   = Math.min(motionOffset * 0.78, 92)
  const cardLift     = Math.min(motionOffset, 118)
  const promptFade   = Math.max(0, 1 - motionOffset / 64)

  const clampMotion = (value: number) => Math.min(118, Math.max(0, value))

  function onWheelMotion(e: WheelEvent<HTMLDivElement>) {
    e.preventDefault()
    setMotionOffset(prev => clampMotion(prev + e.deltaY * 0.22))
  }

  function onTouchStartMotion(e: TouchEvent<HTMLDivElement>) {
    touchYRef.current = e.touches[0]?.clientY ?? null
  }

  function onTouchMoveMotion(e: TouchEvent<HTMLDivElement>) {
    const lastY = touchYRef.current
    const currentY = e.touches[0]?.clientY
    if (lastY == null || currentY == null) return
    e.preventDefault()
    const delta = lastY - currentY
    touchYRef.current = currentY
    setMotionOffset(prev => clampMotion(prev + delta))
  }

  // Build headline with italic gold word
  function Headline() {
    const full   = HEADLINES[lane][step]
    const italic = HEADLINES_ITALIC[lane][step]
    const parts  = full.split(italic)
    return (
      <h2 style={{
        fontFamily: "'Playfair Display', Georgia, serif",
        fontSize: '1.65rem',
        fontWeight: 400,
        lineHeight: 1.2,
        color: '#F5F0E8',
        margin: 0,
        letterSpacing: '-0.01em',
      }}>
        {parts[0]}
        <em style={{ fontStyle: 'italic', color: '#E8B84B' }}>{italic}</em>
        {parts[1]}
      </h2>
    )
  }

  return (
    <div
      onWheel={onWheelMotion}
      onTouchStart={onTouchStartMotion}
      onTouchMove={onTouchMoveMotion}
      onTouchEnd={() => { touchYRef.current = null }}
      style={{
      minHeight: '100vh',
      height: '100dvh',
      background: '#1a1510',
      fontFamily: "'DM Sans', sans-serif",
      color: '#F5F0E8',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflow: 'hidden',
      overflowX: 'hidden',
      overscrollBehavior: 'none',
      touchAction: 'pan-x',
    }}>

      {/* ── Carousel ── */}
      <div style={{ position: 'relative', height: '52vh', overflow: 'hidden', flexShrink: 0 }}>
        {CAROUSEL_SLIDES.map((slide, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              inset: 0,
              opacity: i === slideIndex ? 1 : 0,
              transition: 'opacity 1.4s ease',
            }}
          >
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              style={{ objectFit: 'cover', objectPosition: 'center top' }}
              priority={i === 0}
            />
          </div>
        ))}

        {/* Gradient fade to dark */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to bottom, rgba(18,14,8,0.25) 0%, rgba(18,14,8,0.1) 35%, rgba(18,14,8,0.7) 65%, #1a1510 100%)',
          zIndex: 1,
        }} />

        {/* Dots */}
        <div style={{
          position: 'absolute',
          bottom: 48,
          left: 0, right: 0,
          display: 'flex',
          justifyContent: 'center',
          gap: 5,
          zIndex: 2,
        }}>
          {CAROUSEL_SLIDES.map((_, i) => (
            <div key={i} style={{
              height: 4,
              width: i === slideIndex ? 16 : 4,
              borderRadius: 2,
              background: i === slideIndex ? 'rgba(245,240,232,0.85)' : 'rgba(245,240,232,0.3)',
              transition: 'width 0.35s, background 0.35s',
            }} />
          ))}
        </div>

        {/* Back + Brand */}
        <div style={{
          position: 'absolute',
          top: 18, left: 0, right: 0,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 20px',
        }}>
          <Link href="/" style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            background: 'rgba(18,14,8,0.48)',
            border: '1px solid rgba(245,240,232,0.14)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            borderRadius: 100,
            padding: '7px 13px 7px 9px',
            color: '#F5F0E8',
            fontSize: 12,
            textDecoration: 'none',
          }}>
            <ArrowLeft size={14} /> Back
          </Link>
          <span style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 19,
            fontWeight: 400,
            color: '#F5F0E8',
            textShadow: '0 1px 10px rgba(0,0,0,0.5)',
          }}>
            connexa
          </span>
        </div>
      </div>

      {/* ── Caption row (travels with scroll, stays above card) ── */}
      <div style={{
        padding: '0 20px 12px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        marginTop: -8,
        zIndex: 5,
        transform: `translateY(-${promptLift}px)`,
        transition: 'transform 120ms linear',
        opacity: promptFade,
        transitionProperty: 'transform, opacity',
        willChange: 'transform',
      }}>
        <span style={{
          display: 'inline-block',
          background: 'rgba(14,11,7,0.52)',
          border: '1px solid rgba(245,240,232,0.13)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          borderRadius: 100,
          padding: '7px 15px',
          fontSize: 11,
          fontStyle: 'italic',
          color: 'rgba(245,240,232,0.78)',
          letterSpacing: '0.02em',
          opacity: captionVisible ? 1 : 0,
          transition: 'opacity 0.7s ease',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          maxWidth: '100%',
        }}>
          {CAROUSEL_SLIDES[slideIndex].caption}
        </span>
      </div>

      {/* ── Auth card ── */}
      <div style={{
        padding: '0 16px 48px',
        zIndex: 5,
        transform: `translateY(-${cardLift}px)`,
        transition: 'transform 120ms linear',
        willChange: 'transform',
      }}>
        <div style={{
          background: 'rgba(14,11,7,0.90)',
          border: '1px solid rgba(245,240,232,0.10)',
          borderRadius: 26,
          padding: '26px 22px 22px',
          backdropFilter: 'blur(32px)',
          WebkitBackdropFilter: 'blur(32px)',
          boxShadow: 'inset 0 1px 0 rgba(245,240,232,0.06)',
        }}>

          {/* Verified badge */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            marginBottom: 16,
          }}>
            <div style={{
              width: 20, height: 20,
              border: '1px solid rgba(245,240,232,0.28)',
              borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 10, flexShrink: 0,
            }}>♡</div>
            <span style={{
              fontSize: 10,
              letterSpacing: '0.17em',
              textTransform: 'uppercase',
              color: 'rgba(245,240,232,0.5)',
            }}>
              Verified IIT Bombay Only
            </span>
          </div>

          {/* Headline */}
          <Headline />
          <p style={{
            fontSize: 12,
            color: 'rgba(245,240,232,0.5)',
            margin: '5px 0 22px',
            lineHeight: 1.5,
          }}>
            {SUBS[lane][step]}
          </p>

          {/* Tab switcher */}
          <div style={{
            display: 'flex',
            background: 'rgba(245,240,232,0.06)',
            borderRadius: 14,
            padding: 3,
            marginBottom: 20,
            position: 'relative',
          }}>
            {/* Sliding pill */}
            <div style={{
              position: 'absolute',
              top: 3, bottom: 3, left: 3,
              width: 'calc(50% - 3px)',
              background: '#F5F0E8',
              borderRadius: 11,
              transition: 'transform 0.3s cubic-bezier(0.34,1.4,0.64,1)',
              transform: lane === 'signup' ? 'translateX(0)' : 'translateX(100%)',
              pointerEvents: 'none',
            }} />
            {(['signup', 'login'] as Lane[]).map(l => (
              <button
                key={l}
                onClick={() => {
                  setError('')
                  if (step === 'otp') {
                    setStep('forms')
                    setOtp('')
                  }
                  setLane(l)
                }}
                style={{
                  flex: 1,
                  padding: '11px',
                  border: 'none',
                  background: 'none',
                  color: lane === l ? '#1a1510' : 'rgba(245,240,232,0.5)',
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: 13,
                  fontWeight: 500,
                  borderRadius: 11,
                  cursor: 'pointer',
                  position: 'relative',
                  zIndex: 1,
                  transition: 'color 0.25s',
                }}
              >
                {l === 'signup' ? 'Register' : 'Log In'}
              </button>
            ))}
          </div>

          {/* Step row */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 18,
          }}>
            <span style={{
              fontSize: 10,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'rgba(245,240,232,0.5)',
            }}>
              {isFormsStep ? 'Step 1 of 2' : 'Step 2 of 2'}
            </span>
            <div style={{ display: 'flex', gap: 5 }}>
              {[0, 1].map(i => (
                <div key={i} style={{
                  height: 3,
                  width: (!pip1Done && i === 0) || (pip1Done && i === 1) ? 42 : 28,
                  borderRadius: 2,
                  background: pip1Done && i === 0
                    ? '#C9922A'
                    : (!pip1Done && i === 0) || (pip1Done && i === 1)
                      ? '#F5F0E8'
                      : 'rgba(245,240,232,0.13)',
                  transition: 'width 0.3s, background 0.3s',
                }} />
              ))}
            </div>
          </div>

          {/* ── Step 1: Email ── */}
          {isFormsStep && (
            <div>
              {/* Notice */}
              <div style={{
                display: 'flex',
                gap: 9,
                alignItems: 'flex-start',
                background: 'rgba(201,146,42,0.07)',
                border: '1px solid rgba(201,146,42,0.16)',
                borderRadius: 11,
                padding: '11px 12px',
                fontSize: 11.5,
                color: 'rgba(232,184,75,0.78)',
                lineHeight: 1.5,
                marginBottom: 16,
              }}>
                <span>🔒</span>
                <span>Only <strong>@iitb.ac.in</strong> addresses are accepted.</span>
              </div>

              {/* Email input */}
              <div style={{ marginBottom: 13 }}>
                <label style={{
                  display: 'block',
                  fontSize: 10,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'rgba(245,240,232,0.5)',
                  marginBottom: 7,
                }}>
                  LDAP / Institute ID
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    placeholder="25bxxxx"
                    value={currentEmail}
                    onChange={e => {
                      const val = sanitizePrefix(e.target.value)
                      lane === 'signup' ? setSignupEmail(val) : setLoginEmail(val)
                    }}
                    onKeyDown={e => e.key === 'Enter' && sendOTP(currentEmail, lane)}
                    className={shake ? 'connexa-shake' : ''}
                    style={{
                      width: '100%',
                      background: 'rgba(245,240,232,0.07)',
                      border: '1px solid rgba(245,240,232,0.13)',
                      borderRadius: 13,
                      padding: '14px 90px 14px 16px',
                      fontFamily: "'DM Sans', sans-serif",
                      fontSize: 15,
                      color: '#F5F0E8',
                      outline: 'none',
                      WebkitAppearance: 'none',
                    }}
                  />
                  <span style={{
                    position: 'absolute',
                    right: 14,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontSize: 12,
                    color: 'rgba(201,146,42,0.42)',
                    pointerEvents: 'none',
                    fontStyle: 'italic',
                    opacity: currentEmail.includes('@') ? 0 : 1,
                    transition: 'opacity 0.2s',
                  }}>
                    @iitb.ac.in
                  </span>
                </div>
              </div>

              {/* Error */}
              {error && (
                <p style={{ fontSize: 11, color: '#e07070', margin: '-6px 0 10px', paddingLeft: 2 }}>
                  {error}
                </p>
              )}

              {/* CTA */}
              <button
                onClick={() => sendOTP(currentEmail, lane)}
                disabled={sending || !currentEmail}
                style={{
                  width: '100%',
                  padding: 16,
                  background: sending || !currentEmail ? 'rgba(245,240,232,0.4)' : '#F5F0E8',
                  color: '#1a1510',
                  border: 'none',
                  borderRadius: 100,
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: 12,
                  fontWeight: 600,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  cursor: sending || !currentEmail ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  marginTop: 6,
                  transition: 'background 0.2s, transform 0.15s',
                }}
              >
                {sending ? 'Sending…' : 'Send OTP'} <span>→</span>
              </button>
            </div>
          )}

          {/* ── Step 2: OTP ── */}
          {!isFormsStep && (
            <div>
              <div style={{ marginBottom: 13 }}>
                <label style={{
                  display: 'block',
                  fontSize: 10,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'rgba(245,240,232,0.5)',
                  marginBottom: 7,
                }}>
                  One-Time Password
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="······"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  onKeyDown={e => e.key === 'Enter' && verifyOTP()}
                  className={shake ? 'connexa-shake' : ''}
                  style={{
                    width: '100%',
                    background: 'rgba(245,240,232,0.07)',
                    border: '1px solid rgba(245,240,232,0.13)',
                    borderRadius: 13,
                    padding: '16px',
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: 26,
                    fontWeight: 500,
                    color: '#F5F0E8',
                    textAlign: 'center',
                    letterSpacing: '0.3em',
                    outline: 'none',
                    WebkitAppearance: 'none',
                    MozAppearance: 'textfield',
                  }}
                  autoFocus
                />
                {/* Sent to + resend */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 9,
                  fontSize: 11,
                  color: 'rgba(245,240,232,0.5)',
                }}>
                  <span>Sent to {otpEmail}@iitb.ac.in</span>
                  <button
                    onClick={() => { sendOTP(otpEmail, otpLane) }}
                    disabled={!canResend}
                    style={{
                      background: 'none',
                      border: 'none',
                      borderBottom: canResend ? '1px solid rgba(232,184,75,0.28)' : '1px solid transparent',
                      color: canResend ? '#E8B84B' : 'rgba(245,240,232,0.35)',
                      fontFamily: "'DM Sans', sans-serif",
                      fontSize: 11,
                      cursor: canResend ? 'pointer' : 'default',
                      padding: 0,
                    }}
                  >
                    {canResend ? 'Resend OTP' : `Resend (${resendTimer}s)`}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <p style={{ fontSize: 11, color: '#e07070', margin: '-6px 0 10px', paddingLeft: 2 }}>
                  {error}
                </p>
              )}

              {/* Verify CTA */}
              <button
                onClick={verifyOTP}
                disabled={sending || otp.length !== 6}
                style={{
                  width: '100%',
                  padding: 16,
                  background: sending || otp.length !== 6 ? 'rgba(245,240,232,0.4)' : '#F5F0E8',
                  color: '#1a1510',
                  border: 'none',
                  borderRadius: 100,
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: 12,
                  fontWeight: 600,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  cursor: sending || otp.length !== 6 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  marginTop: 6,
                  transition: 'background 0.2s, transform 0.15s',
                }}
              >
                {sending ? 'Verifying…' : 'Verify & Enter'} <span>→</span>
              </button>

              {/* Change email */}
              <button
                onClick={() => { setStep('forms'); setError(''); setOtp('') }}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: '1px solid rgba(245,240,232,0.15)',
                  color: 'rgba(245,240,232,0.5)',
                  fontSize: 12,
                  cursor: 'pointer',
                  fontFamily: "'DM Sans', sans-serif",
                  display: 'block',
                  margin: '13px auto 0',
                  padding: 0,
                }}
              >
                ← Change email
              </button>
            </div>
          )}

          {/* Bottom note */}
          <p style={{
            marginTop: 18,
            fontSize: 12,
            color: 'rgba(245,240,232,0.5)',
            textAlign: 'left',
          }}>
            {lane === 'signup'
              ? <>Have an account? <button onClick={() => { setLane('login'); setError('') }} style={{ background: 'none', border: 'none', borderBottom: '1px solid rgba(232,184,75,0.28)', color: '#E8B84B', fontSize: 12, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", padding: 0 }}>Log in</button></>
              : <>New here? <button onClick={() => { setLane('signup'); setError('') }} style={{ background: 'none', border: 'none', borderBottom: '1px solid rgba(232,184,75,0.28)', color: '#E8B84B', fontSize: 12, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", padding: 0 }}>Register</button></>
            }
          </p>

        </div>
      </div>

      {/* Shake keyframe injected once */}
      <style>{`
        @keyframes connexa-shake {
          0%,100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        .connexa-shake { animation: connexa-shake 0.35s ease; }

        input:focus {
          border-color: rgba(201,146,42,0.55) !important;
          background: rgba(245,240,232,0.09) !important;
        }
      `}</style>
    </div>
  )
}
