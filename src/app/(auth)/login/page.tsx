'use client'

import { useEffect, useRef, useState, type TouchEvent, type WheelEvent } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { BackIcon, CheckSuccessIcon, IntentDatingIcon, OpenArrowIcon, RouteLockedIcon } from '@/components/icons'
import { MuteButton, useSFX } from '@/lib/sfx'
import { nextRouteForProfile } from '@/lib/pool-onboarding'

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
  const sfx = useSFX()
  const [signupEmail, setSignupEmail]   = useState('')
  const [loginEmail, setLoginEmail]     = useState('')
  const [otpEmail, setOtpEmail]         = useState('')
  const [otp, setOtp]                   = useState('')
  const [otpLane, setOtpLane]           = useState<Lane>('signup')
  const [step, setStep]                 = useState<Step>('forms')
  const [lane, setLane]                 = useState<Lane>('signup')
  const [loading, setLoading]           = useState(true)
  const [sending, setSending]           = useState(false)
  const [otpVerified, setOtpVerified]   = useState(false)
  const [isIgniting, setIsIgniting]     = useState(false)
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
  const otpSendInFlightRef = useRef(false)
  const otpVerifyInFlightRef = useRef(false)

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
        .select('id, onboarding_completed, primary_pool, pool_onboarding, looking_for, photos, year, department, hostel, interests, prompt_responses, corridor_prefs')
        .eq('id', userId)
        .maybeSingle()

      let resolvedProfile = profile as {
        onboarding_completed?: boolean | null
        primary_pool?: string | null
        pool_onboarding?: unknown
        looking_for?: string | null
        photos?: unknown
        year?: string | null
        department?: string | null
        hostel?: string | null
        interests?: unknown
        prompt_responses?: unknown
        corridor_prefs?: unknown
      } | null

      if (profileError) {
        const missingColumn =
          profileError.code === '42703' ||
          profileError.code === 'PGRST204' ||
          (typeof profileError.message === 'string' &&
            (
              (profileError.message.toLowerCase().includes('column') &&
                profileError.message.toLowerCase().includes('does not exist')) ||
              (profileError.message.toLowerCase().includes('schema cache') &&
                profileError.message.toLowerCase().includes('column'))
            ))

        if (!missingColumn) return false

        const { data: fallback, error: fallbackError } = await supabase
          .from('profiles')
          .select('id, onboarding_completed, looking_for, photos, year, department, hostel, interests, prompt_responses, corridor_prefs')
          .eq('id', userId)
          .maybeSingle()

        if (fallbackError) return false
        resolvedProfile = fallback as {
          onboarding_completed?: boolean | null
          primary_pool?: string | null
          pool_onboarding?: unknown
          looking_for?: string | null
          photos?: unknown
          year?: string | null
          department?: string | null
          hostel?: string | null
          interests?: unknown
          prompt_responses?: unknown
          corridor_prefs?: unknown
        } | null
      }

      const next = nextRouteForProfile(
        {
          primary_pool: resolvedProfile?.primary_pool ?? null,
          looking_for: resolvedProfile?.looking_for ?? null,
          onboarding_completed: resolvedProfile?.onboarding_completed ?? null,
          pool_onboarding: resolvedProfile?.pool_onboarding ?? null,
          photos: resolvedProfile?.photos ?? null,
          year: resolvedProfile?.year ?? null,
          department: resolvedProfile?.department ?? null,
          hostel: resolvedProfile?.hostel ?? null,
          interests: resolvedProfile?.interests ?? null,
          prompt_responses: resolvedProfile?.prompt_responses ?? null,
          corridor_prefs: resolvedProfile?.corridor_prefs ?? null,
        },
      )
      if (typeof window !== 'undefined') {
        window.location.assign(next)
      } else {
        router.replace(next)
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
    sfx.loginError()
    setShake(true)
    setTimeout(() => setShake(false), 350)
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
          return { exists: null, emailConfirmed: null, otpAlreadySent: false, error: payload.error }
        }
      }
    } catch {}

    return { exists: null, emailConfirmed: null, otpAlreadySent: false }
  }

  async function sendOTP(rawEmail: string, selectedLane: Lane) {
    if (otpSendInFlightRef.current) return

    setError('')
    const emailPrefix = normalizePrefix(rawEmail)
    if (!/^25b[0-9]{4}$/.test(emailPrefix)) {
      setError('Only freshers can login: use 25Bxxxx@iitb.ac.in')
      triggerShake()
      return
    }

    otpSendInFlightRef.current = true
    sfx.loginOtpSend()
    setLane(selectedLane)
    setOtpEmail(emailPrefix)
    setOtpLane(selectedLane)
    setSending(true)

    try {
      const fullEmail = `${emailPrefix}@iitb.ac.in`
      const existence = await resolveAccountExistence(fullEmail)

      if (existence.error && (existence.error.toLowerCase().includes('rate limit') || existence.error.toLowerCase().includes('security'))) {
        setError(existence.error)
        triggerShake()
        return
      }

      if (existence.exists !== null) {
        const exists = existence.exists

        if (selectedLane === 'signup' && exists && existence.emailConfirmed === true) {
          setError(ERR_USER_EXISTS)
          triggerShake()
          return
        }

        if (selectedLane === 'login' && !exists) {
          setError(ERR_USER_NOT_FOUND)
          triggerShake()
          return
        }

        if (selectedLane === 'login' && exists && existence.emailConfirmed === false) {
          setError(ERR_ACCOUNT_NOT_VERIFIED)
          triggerShake()
          return
        }
      }

      const { error: authError } = await supabase.auth.signInWithOtp({
        email: fullEmail,
        options: { shouldCreateUser: selectedLane === 'signup' },
      })

      if (authError) {
        const message = authError.message.toLowerCase()
        if (selectedLane === 'login' && (message.includes('not found') || message.includes('user not found') || message.includes('no user'))) {
          setError(ERR_USER_NOT_FOUND)
        } else if (selectedLane === 'signup' && (message.includes('already') || message.includes('exists'))) {
          setError(ERR_USER_EXISTS)
        } else if (message.includes('rate limit') || message.includes('security purposes')) {
          setError('Too many OTP requests. Wait 60 seconds and try again.')
        } else if (selectedLane === 'login' && (message.includes('confirm your email') || message.includes('email not confirmed'))) {
          setError(ERR_ACCOUNT_NOT_VERIFIED)
        } else {
          setError(authError.message)
        }
        triggerShake()
        return
      }

      setIsIgniting(true)
      setTimeout(() => {
        setIsIgniting(false)
        setStep('otp')
        setOtp('')
        startResendTimer()
      }, 2000)
    } finally {
      otpSendInFlightRef.current = false
      setSending(false)
    }
  }

  async function verifyOTP() {
    if (otpVerifyInFlightRef.current) return

    setError('')

    if (otpVerified) {
      otpVerifyInFlightRef.current = true
      setSending(true)
      try {
        const { data: userData, error: userError } = await supabase.auth.getUser()
        if (userError || !userData.user) {
          setOtpVerified(false)
          setError('Session expired. Please request OTP again.')
          triggerShake()
          return
        }

        const redirected = await checkProfileAndRedirect(userData.user.id)
        if (!redirected && typeof window !== 'undefined') {
          window.location.assign('/discover')
        }
      } finally {
        otpVerifyInFlightRef.current = false
        setSending(false)
      }
      return
    }

    const normalizedOtp = otp.trim()

    if (normalizedOtp.length !== 6) {
      setError('Please enter the 6-digit code.')
      triggerShake()
      return
    }

    setOtpVerified(false)
    otpVerifyInFlightRef.current = true
    setSending(true)

    try {
      const emailPrefix = normalizePrefix(otpEmail)
      const email = `${emailPrefix}@iitb.ac.in`
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: normalizedOtp,
        // signInWithOtp(email) issues an email OTP token; verify with type=email.
        type: 'email',
      })

      if (verifyError) {
        const lower = verifyError.message.toLowerCase()
        const isExpired = lower.includes('expired') || lower.includes('token has expired')
        const isInvalid = lower.includes('invalid') || lower.includes('incorrect') || lower.includes('wrong')
        const isRateLimited = lower.includes('rate limit') || lower.includes('security purposes')

        if (isExpired) {
          setError('OTP expired. Please request a new one.')
        } else if (isRateLimited) {
          setError('Too many attempts. Please wait a minute and try again.')
        } else if (isInvalid) {
          setError('Wrong OTP entered.')
        } else {
          setError(verifyError.message)
        }
        triggerShake()
        return
      }

      if (!data.user) {
        setError('Login failed. Please request OTP again.')
        return
      }

      sfx.loginOtpSuccess()
      setOtpVerified(true)
      sfx.loginStarRun()
      await new Promise((resolve) => setTimeout(resolve, 280))
      const redirected = await checkProfileAndRedirect(data.user.id)
      if (!redirected && typeof window !== 'undefined') {
        window.location.assign('/discover')
      }
    } finally {
      otpVerifyInFlightRef.current = false
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09080c]">
        <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: '32px', fontStyle: 'italic', color: '#e8c96a' }}>connexa</span>
      </div>
    )
  }

  const currentEmail = lane === 'signup' ? signupEmail : loginEmail
  const isFormsStep  = step === 'forms'
  const pip1Done     = step === 'otp'
  const MAX_MOTION = 168
  const promptLift   = Math.min(motionOffset * 0.82, 124)
  const cardLift     = Math.min(motionOffset, 162)
  const promptFade   = Math.max(0, 1 - motionOffset / 82)

  const clampMotion = (value: number) => Math.min(MAX_MOTION, Math.max(0, value))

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

  function Headline() {
    const full   = HEADLINES[lane][step]
    const italic = HEADLINES_ITALIC[lane][step]
    const parts  = full.split(italic)
    return (
      <h2 className="t-display-sm" style={{ marginBottom: '8px', transform: 'translateZ(0)', WebkitBackfaceVisibility: 'hidden', backfaceVisibility: 'hidden' }}>
        {parts[0]}<em>{italic}</em>{parts[1]}
      </h2>
    )
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,400&family=DM+Sans:wght@300;400;500&family=DM+Mono:wght@300;400&display=swap');

        :root {
          /* Colors */
          --void: #09080c; --base: #0d0c11; --lift: #121118;
          --star-gold: #e8c96a; --star-mid: #c9a84c; --star-dim: #8a7040;
          --t1: #f4f0e8; --t2: #c8c0b0; --t3: #7a7268; --t4: #4a4540;
          --accent-d: #c87878; /* Rose star for errors */
          
          /* Liquid Glass */
          --glass-bg: rgba(255, 255, 255, 0.055);
          --glass-border: rgba(255, 255, 255, 0.10);
          --glass-shadow: 0 8px 32px rgba(0,0,0,0.45), 0 2px 8px rgba(0,0,0,0.3);
          --glass-shadow-sm: 0 4px 16px rgba(0,0,0,0.35), 0 1px 4px rgba(0,0,0,0.25);
          
          /* Motion */
          --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
          --ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1);
          --ease-glass: cubic-bezier(0.25, 0.46, 0.45, 0.94);
          --dur-fast: 220ms; --dur-mid: 380ms;
        }

        body { font-family: 'DM Sans', sans-serif; background: var(--void); color: var(--t1); margin: 0 auto; }

        /* Typography Components */
        .t-display-sm { font-family: 'Cormorant Garamond', serif; font-size: 36px; font-weight: 300; line-height: 1.05; letter-spacing: -0.015em; color: var(--t1); }
        .t-display-sm em { font-style: italic; color: var(--star-gold); }
        .t-label { font-family: 'DM Mono', monospace; font-size: 9px; font-weight: 400; letter-spacing: 0.28em; text-transform: uppercase; color: var(--star-mid); }
        .t-body { font-family: 'DM Sans', sans-serif; font-size: 13px; font-weight: 400; color: var(--t2); line-height: 1.8; }
        .t-caption { font-family: 'DM Sans', sans-serif; font-size: 11px; font-weight: 400; color: var(--t3); line-height: 1.6; font-style: italic; letter-spacing: 0.02em; }

        /* Overlay */
        .ds-overlay { position: absolute; inset: 0; z-index: 1; background: linear-gradient(to top, rgba(9,8,12,1) 0%, rgba(9,8,12,0.85) 45%, rgba(9,8,12,0.3) 100%); pointer-events: none; }
        .ds-overlay::before { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse 70% 50% at 15% 5%, rgba(168,159,212,0.06) 0%, transparent 55%), radial-gradient(ellipse 50% 60% at 85% 20%, rgba(232,201,106,0.05) 0%, transparent 55%); pointer-events: none; }
        .ds-overlay::after { content: ''; position: absolute; inset: 0; background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)' opacity='0.032'/%3E%3C/svg%3E"); opacity: 0.5; mix-blend-mode: overlay; pointer-events: none; }

        /* Liquid Glass Card */
        .glass-card {
          background: var(--glass-bg); border: 1px solid var(--glass-border);
          backdrop-filter: blur(24px) saturate(1.5); -webkit-backdrop-filter: blur(24px) saturate(1.5);
          border-radius: 26px; position: relative; overflow: hidden; box-shadow: var(--glass-shadow);
        }
        .glass-card::before {
          content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.12) 30%, rgba(255,255,255,0.12) 70%, transparent); z-index: 2;
        }

        /* Buttons */
        .btn-glass-pill {
          display: inline-flex; align-items: center; gap: 8px; padding: 11px 20px; border-radius: 100px;
          font-family: 'DM Sans', sans-serif; font-size: 11px; font-weight: 500; letter-spacing: 0.12em; text-transform: uppercase;
          color: var(--t1); background: var(--glass-bg); border: 1px solid var(--glass-border);
          backdrop-filter: blur(20px) saturate(1.4); -webkit-backdrop-filter: blur(20px) saturate(1.4);
          box-shadow: var(--glass-shadow-sm), inset 0 1px 0 rgba(255,255,255,0.07); text-decoration: none; position: relative; overflow: hidden;
        }
        .btn-glass-pill::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.14) 40%, rgba(255,255,255,0.14) 60%, transparent); }

        .btn-primary {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 15px 32px; border-radius: 100px;
          font-family: 'DM Sans', sans-serif; font-size: 12px; font-weight: 500; letter-spacing: 0.14em; text-transform: uppercase;
          border: none; outline: none; color: #1a1510; background: linear-gradient(145deg, #f0d880 0%, #e8b840 40%, #d49020 100%);
          box-shadow: 0 0 0 1px rgba(232,185,80,0.3), 0 4px 20px rgba(200,140,30,0.3), inset 0 1px 0 rgba(255,240,160,0.4);
          transition: transform var(--dur-fast) var(--ease-spring), box-shadow var(--dur-fast) var(--ease-glass), opacity var(--dur-fast);
          position: relative; overflow: hidden; cursor: pointer; width: 100%;
        }
        .btn-primary::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 50%; background: linear-gradient(to bottom, rgba(255,255,255,0.18) 0%, transparent 100%); pointer-events: none; }
        .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; transform: none !important; box-shadow: none !important; }

        /* Tabs */
        .tab-bar { display: flex; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); border-radius: 100px; padding: 3px; position: relative; backdrop-filter: blur(16px); width: 100%; }
        .tab-pill { position: absolute; top: 3px; bottom: 3px; left: 3px; width: calc(50% - 3px); background: rgba(255,255,255,0.10); border: 1px solid rgba(255,255,255,0.12); border-radius: 98px; box-shadow: 0 2px 8px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.10); transition: transform 300ms var(--ease-spring); pointer-events: none; z-index: 1; }
        .tab-pill.right { transform: translateX(100%); }
        .tab-btn { position: relative; z-index: 2; flex: 1; padding: 11px 0; border-radius: 98px; border: none; background: transparent; font-family: 'DM Sans', sans-serif; font-size: 13px; font-weight: 500; cursor: pointer; transition: color var(--dur-fast) var(--ease-glass); color: var(--t3); text-align: center; }
        .tab-btn.active { color: var(--t1); }

        /* Inputs */
        .field-label { font-family: 'DM Mono', monospace; font-size: 9px; letter-spacing: 0.22em; text-transform: uppercase; color: var(--t3); display: block; margin-bottom: 8px; }
        .field-input { width: 100%; padding: 14px 18px; border-radius: 16px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); backdrop-filter: blur(12px); color: var(--t1); font-family: 'DM Sans', sans-serif; font-size: 14px; font-weight: 300; outline: none; transition: border-color var(--dur-fast) var(--ease-glass), background var(--dur-fast) var(--ease-glass), box-shadow var(--dur-fast) var(--ease-glass); }
        .field-input::placeholder { color: var(--t4); }
        .field-input:focus { border-color: rgba(232,201,106,0.45); background: rgba(232,201,106,0.04); box-shadow: 0 0 0 3px rgba(232,201,106,0.08), 0 4px 16px rgba(0,0,0,0.3); }

        /* Animations */
        @keyframes connexa-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
        .connexa-shake { animation: connexa-shake 350ms ease; }

        @keyframes star-ignite {
          0% { transform: scale(0); opacity: 0; filter: blur(12px); }
          30% { transform: scale(1.6); opacity: 1; filter: blur(4px); }
          60% { transform: scale(0.9); opacity: 0.8; filter: blur(0px); }
          100% { transform: scale(1); opacity: 0.9; filter: blur(0px); }
        }

        @keyframes fade-in-out {
          0% { opacity: 0; transform: translateY(10px); }
          20% { opacity: 1; transform: translateY(0); }
          80% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(-10px); }
        }

        .ignition-overlay {
          position: fixed; top: 32px; right: 32px; z-index: 100;
          display: flex; flex-direction: column; align-items: flex-end; gap: 12px;
          pointer-events: none;
        }
        .ignition-star {
          width: 24px; height: 24px; background: var(--star-gold);
          clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%);
          box-shadow: 0 0 20px var(--star-gold);
          animation: star-ignite 1s var(--ease-spring) forwards;
        }
        .ignition-label {
          font-family: 'DM Mono', monospace; font-size: 10px; letter-spacing: 0.1em;
          color: var(--star-gold); text-transform: uppercase;
          animation: fade-in-out 2s var(--ease-out) forwards;
        }
      `}} />

      <div
        onWheel={onWheelMotion}
        onTouchStart={onTouchStartMotion}
        onTouchMove={onTouchMoveMotion}
        onTouchEnd={() => { touchYRef.current = null }}
        style={{ minHeight: '100vh', height: '100dvh', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden', overscrollBehavior: 'none', touchAction: 'pan-x' }}
      >
        {/* ── Carousel ── */}
        <div style={{ position: 'relative', height: '52vh', overflow: 'hidden', flexShrink: 0, zIndex: 0 }}>
          {CAROUSEL_SLIDES.map((slide, i) => (
            <div key={i} style={{ position: 'absolute', inset: 0, opacity: i === slideIndex ? 1 : 0, transition: 'opacity 1.4s var(--ease-out)' }}>
              <Image src={slide.src} alt={slide.alt} fill style={{ objectFit: 'cover', objectPosition: 'center top' }} priority={i === 0} />
            </div>
          ))}
          <div className="ds-overlay" />
          
          {/* Back Button */}
          <Link href="/" className="btn-glass-pill" style={{ position: 'absolute', top: 20, left: 20, zIndex: 10 }} onClick={() => sfx.navigateBack()}>
            <BackIcon size={14} active /> Back
          </Link>
          <div style={{ position: 'absolute', top: 20, right: 16, zIndex: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: '22px', fontStyle: 'italic', color: 'var(--t1)', textShadow: '0 2px 12px rgba(0,0,0,0.6)' }}>
              connexa
            </span>
            <MuteButton />
          </div>
        </div>

        {/* ── Caption row ── */}
        <div style={{ padding: '0 24px 12px', display: 'flex', zIndex: 5, transform: `translateY(-${promptLift}px)`, opacity: promptFade, transitionProperty: 'transform, opacity', willChange: 'transform' }}>
          <span className="t-caption" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(12px)', borderRadius: '100px', padding: '7px 16px', opacity: captionVisible ? 1 : 0, transition: 'opacity 0.7s var(--ease-out)' }}>
            {CAROUSEL_SLIDES[slideIndex].caption}
          </span>
        </div>

        {/* ── Auth card ── */}
        <div style={{ padding: '0 16px 48px', zIndex: 5, transform: `translateY(-${cardLift}px)`, willChange: 'transform', width: '100%', maxWidth: '440px', margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '32px 28px' }}>
            
            {/* Verified badge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <div style={{ width: 19, height: 19, border: '1px solid var(--glass-border)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <IntentDatingIcon size={12} />
              </div>
              <span className="t-label" style={{ letterSpacing: '0.15em', color: 'var(--t3)' }}>Verified IIT Bombay Only</span>
            </div>

            {/* Headline */}
            <Headline />
            <p className="t-body" style={{ marginBottom: '24px' }}>{SUBS[lane][step]}</p>

            {/* Tab switcher */}
            <div className="tab-bar" style={{ marginBottom: '24px' }}>
              <div className={`tab-pill ${lane === 'login' ? 'right' : ''}`} />
              <button className={`tab-btn ${lane === 'signup' ? 'active' : ''}`} onClick={() => { sfx.loginTabRegister(); setError(''); if(step==='otp'){setStep('forms'); setOtp('')}; setLane('signup') }}>Register</button>
              <button className={`tab-btn ${lane === 'login' ? 'active' : ''}`} onClick={() => { sfx.loginTabLogin(); setError(''); if(step==='otp'){setStep('forms'); setOtp('')}; setLane('login') }}>Log In</button>
            </div>

            {/* Step row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <span className="t-label">Step {isFormsStep ? '1' : '2'} of 2</span>
              <div style={{ display: 'flex', gap: '4px' }}>
                {[0, 1].map(i => (
                  <div key={i} style={{
                    height: '2px',
                    width: (!pip1Done && i === 0) || (pip1Done && i === 1) ? '40px' : '24px',
                    borderRadius: '2px',
                    background: pip1Done && i === 0 ? 'var(--star-gold)' : (!pip1Done && i === 0) || (pip1Done && i === 1) ? 'var(--t1)' : 'rgba(255,255,255,0.1)',
                    transition: 'width var(--dur-mid) var(--ease-glass), background var(--dur-mid) var(--ease-glass)',
                  }} />
                ))}
              </div>
            </div>

            {/* ── Step 1: Forms ── */}
            {isFormsStep && (
              <div>
                <div style={{ background: 'rgba(232,201,106,0.05)', border: '1px solid rgba(232,201,106,0.14)', borderLeft: '3px solid var(--star-mid)', padding: '12px 16px', borderRadius: '12px', marginBottom: '20px', display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                  <RouteLockedIcon size={13} />
                  <span className="t-body" style={{ fontSize: '12.5px', color: 'var(--star-gold)' }}>Only <strong style={{ color: 'var(--t1)', fontWeight: 500 }}>@iitb.ac.in</strong> addresses are accepted.</span>
                </div>

                <div style={{ marginBottom: '16px', position: 'relative' }}>
                  <label className="field-label">LDAP / Institute ID</label>
                  <input
                    type="text"
                    placeholder="25bxxxx"
                    value={currentEmail}
                    onChange={e => { const val = sanitizePrefix(e.target.value); lane === 'signup' ? setSignupEmail(val) : setLoginEmail(val) }}
                    onFocus={() => sfx.loginInputFocus()}
                    onKeyDown={e => e.key === 'Enter' && sendOTP(currentEmail, lane)}
                    className={`field-input ${shake ? 'connexa-shake' : ''}`}
                    style={{ paddingRight: '90px' }}
                  />
                  <span style={{ position: 'absolute', right: 16, top: 41, fontSize: '12px', color: 'var(--t4)', pointerEvents: 'none', fontStyle: 'italic', opacity: currentEmail.includes('@') ? 0 : 1, transition: 'opacity var(--dur-fast)' }}>
                    @iitb.ac.in
                  </span>
                </div>

                {error && <p style={{ color: 'var(--accent-d)', fontSize: '11px', fontFamily: "'DM Mono', monospace", marginBottom: '12px', paddingLeft: '4px' }}>{error}</p>}

                <button onClick={() => sendOTP(currentEmail, lane)} disabled={sending || !currentEmail} className="btn-primary" style={{ marginTop: '8px' }}>
                  {sending ? 'Your light is incoming…' : 'Send OTP'} <span style={{ marginLeft: 4, display: 'inline-flex' }}><OpenArrowIcon size={14} active tone="dark" /></span>
                </button>
              </div>
            )}

            {/* ── Step 2: OTP ── */}
            {!isFormsStep && (
              <div>
                <div style={{ marginBottom: '16px' }}>
                  <label className="field-label">One-Time Password</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="······"
                    value={otp}
                    onChange={e => { setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setOtpVerified(false) }}
                    onFocus={() => sfx.loginInputFocus()}
                    onKeyDown={e => e.key === 'Enter' && verifyOTP()}
                    className={`field-input ${shake ? 'connexa-shake' : ''}`}
                    style={{ fontSize: '24px', textAlign: 'center', letterSpacing: '0.3em', padding: '16px' }}
                    autoFocus
                  />
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                    <span className="t-caption" style={{ fontStyle: 'normal' }}>Sent to {otpEmail}@iitb.ac.in</span>
                    <button onClick={() => sendOTP(otpEmail, otpLane)} disabled={!canResend} style={{ background: 'none', border: 'none', color: canResend ? 'var(--star-gold)' : 'var(--t4)', fontFamily: "'DM Mono', monospace", fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', cursor: canResend ? 'pointer' : 'default', padding: 0, borderBottom: canResend ? '1px solid rgba(232,201,106,0.3)' : 'none' }}>
                      {canResend ? 'Resend OTP' : `Resend (${resendTimer}s)`}
                    </button>
                  </div>
                  {otpVerified && (
                    <div style={{ marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 6, color: '#8ab87a', fontFamily: "'DM Mono', monospace", fontSize: '10px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      <CheckSuccessIcon size={12} />
                      Verified
                    </div>
                  )}
                </div>

                {error && <p style={{ color: 'var(--accent-d)', fontSize: '11px', fontFamily: "'DM Mono', monospace", marginBottom: '12px', paddingLeft: '4px' }}>{error}</p>}

                <button onClick={verifyOTP} disabled={sending || otp.length !== 6} className="btn-primary" style={{ marginTop: '8px' }}>
                  {sending ? 'Verifying…' : 'Verify & Enter'} <span style={{ marginLeft: 4, display: 'inline-flex' }}><OpenArrowIcon size={14} active tone="dark" /></span>
                </button>

                <button onClick={() => { sfx.navigateBack(); setStep('forms'); setError(''); setOtp('') }} style={{ background: 'none', border: 'none', color: 'var(--t3)', fontSize: '12px', cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", display: 'block', margin: '20px auto 0', padding: 0, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  <span style={{ marginRight: 6, display: 'inline-flex', verticalAlign: 'middle' }}><BackIcon size={12} /></span>
                  Change email
                </button>
              </div>
            )}

            {/* Bottom note */}
            <p style={{ marginTop: '24px', fontSize: '12px', color: 'var(--t3)' }}>
              {lane === 'signup'
                ? <>Have an account? <button onClick={() => { sfx.loginTabLogin(); setLane('login'); setError('') }} style={{ background: 'none', border: 'none', borderBottom: '1px solid rgba(232,201,106,0.3)', color: 'var(--star-gold)', fontSize: '12px', cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", padding: 0, marginLeft: '4px' }}>Log in</button></>
                : <>New here? <button onClick={() => { sfx.loginTabRegister(); setLane('signup'); setError('') }} style={{ background: 'none', border: 'none', borderBottom: '1px solid rgba(232,201,106,0.3)', color: 'var(--star-gold)', fontSize: '12px', cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", padding: 0, marginLeft: '4px' }}>Register</button></>
              }
            </p>

          </div>
        </div>

        {isIgniting && (
          <div className="ignition-overlay">
            <div className="ignition-star" />
            <div className="ignition-label">Your star is being verified</div>
          </div>
        )}
      </div>
    </>
  )
}
