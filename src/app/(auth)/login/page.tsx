'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronLeft, Heart, Lock, Sparkles, RotateCcw } from 'lucide-react'

const SLIDES = [
  {
    src: '/welcome/iitb-4.jpg',
    alt: 'Convocation Hall',
    prompt: 'Your next date might start right here',
  },
  {
    src: '/welcome/iitb-5.jpg',
    alt: 'Main Building',
    prompt: 'Every love story needs a backdrop this iconic',
  },
  {
    src: '/welcome/h1-iitb.webp',
    alt: 'Hostel Area',
    prompt: 'Late night walks, early morning sparks',
  },
  {
    src: '/welcome/iitb-boat.webp',
    alt: 'Boat Club',
    prompt: 'Sunset walks along the lake — who with?',
  },
]

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<'email' | 'otp'>('email')
  const [lane, setLane] = useState<'signup' | 'login'>('signup')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [slide, setSlide] = useState(0)
  const supabase = createClient()
  const router = useRouter()
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  // Auto-advance carousel
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setSlide(s => (s + 1) % SLIDES.length)
    }, 3500)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [])

  useEffect(() => {
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession()
      const session = data.session
      if (session) {
        await checkProfileAndRedirect(session.user.id)
      } else {
        setLoading(false)
      }
    }
    loadSession()
  }, [])

  async function checkProfileAndRedirect(userId: string) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, onboarding_completed')
      .eq('id', userId)
      .maybeSingle()

    if (profile?.onboarding_completed) {
      router.replace('/discover')
    } else {
      router.replace('/onboarding/photos')
    }
  }

  function normalizeEmailPrefix(raw: string): string {
    return raw.trim().toLowerCase().replace(/@iitb\.ac\.in$/, '')
  }

  async function sendOTP() {
    setError('')
    const emailPrefix = normalizeEmailPrefix(email)
    if (!/^25b[0-9]{4}$/.test(emailPrefix)) {
      setError('Only freshers can login: use email format 25Bxxxx@iitb.ac.in')
      return
    }
    setEmail(emailPrefix)
    setSending(true)
    const { error } = await supabase.auth.signInWithOtp({
      email: `${emailPrefix}@iitb.ac.in`,
      options: { shouldCreateUser: true },
    })
    if (error) {
      const message = error.message.toLowerCase()
      if (message.includes('rate limit') || message.includes('security purposes')) {
        setError('Too many OTP requests. Please wait 60 seconds and try again.')
      } else {
        setError(error.message)
      }
    } else {
      setStep('otp')
    }
    setSending(false)
  }

  async function verifyOTP() {
    setError('')
    if (otp.length !== 6) { setError('Please enter the 6-digit code.'); return }
    setSending(true)
    const emailPrefix = normalizeEmailPrefix(email)
    const { data, error } = await supabase.auth.verifyOtp({
      email: `${emailPrefix}@iitb.ac.in`, token: otp, type: 'email',
    })
    if (error) {
      setError(error.message.toLowerCase().includes('expired')
        ? 'OTP expired. Please request a new code.'
        : 'Invalid code. Please try again.')
      setSending(false)
      return
    }
    if (!data.user) {
      setError('Login failed. Please request OTP again.')
      setSending(false)
      return
    }
    await checkProfileAndRedirect(data.user.id)
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#1A0A0A]">
      <div className="text-white font-serif text-4xl tracking-tight">connexa</div>
    </div>
  )

  return (
    <div className="min-h-screen max-h-screen overflow-hidden flex flex-col bg-[#1A0A0A] relative">

      {/* ── HERO CAROUSEL — full bleed, starts at pixel 0 ── */}
      <div className="relative w-full flex-shrink-0" style={{ height: '35vh' }}>

        {/* Slides */}
        {SLIDES.map((s, i) => (
          <div
            key={i}
            className="absolute inset-0 transition-opacity duration-700"
            style={{ opacity: slide === i ? 1 : 0 }}
          >
            <Image
              src={s.src}
              alt={s.alt}
              fill
              priority={i === 0}
              className="object-cover"
            />
          </div>
        ))}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/75 z-10" />

        {/* ── HEADER overlaid on carousel ── */}
        <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-5 pt-10">
          <Link
            href="/"
            className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/20 transition-all active:scale-95"
            style={{
              background: 'rgba(255,255,255,0.10)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              boxShadow: '0 2px 16px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.15)',
            }}
          >
            <ChevronLeft className="w-3.5 h-3.5 text-white stroke-[2.5]" />
            <span className="text-[11px] font-bold text-white uppercase tracking-widest">Back Home</span>
          </Link>
          <div className="font-serif text-[26px] text-white tracking-tight drop-shadow-lg">connexa</div>
        </div>

        {/* ── Caption + dots at carousel bottom ── */}
        <div
          className="absolute bottom-0 left-0 right-0 z-20 px-5 py-3 flex items-center justify-between"
          style={{
            background: 'rgba(10,2,2,0.50)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderTop: '1px solid rgba(255,255,255,0.07)',
          }}
        >
          <p className="text-white/85 text-[12px] font-medium italic leading-snug flex-1 pr-4">
            {SLIDES[slide].prompt}
          </p>
          <div className="flex gap-1.5 items-center flex-shrink-0">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                onClick={() => setSlide(i)}
                className="rounded-full transition-all duration-300"
                style={{
                  width: slide === i ? 18 : 6,
                  height: 6,
                  background: slide === i ? '#C9A84C' : 'rgba(255,255,255,0.35)',
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── CONTENT BELOW CAROUSEL ── */}
      <div className="flex-1 overflow-y-auto flex flex-col" style={{ background: '#1A0A0A' }}>

        {/* Hero text */}
        <div className="px-6 pt-5 pb-3 text-center flex-shrink-0">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="h-px w-8 bg-white/12" />
            <div className="flex items-center gap-1.5">
              <div
                className="w-4 h-4 rounded-full flex items-center justify-center border border-white/15"
                style={{ background: 'rgba(255,255,255,0.07)' }}
              >
                <Heart className="w-2 h-2 text-white fill-white" />
              </div>
              <span className="text-[9px] font-bold text-white/50 uppercase tracking-[0.2em]">
                Verified IIT Bombay Only
              </span>
            </div>
            <div className="h-px w-8 bg-white/12" />
          </div>

          <h1 className="font-serif text-[27px] leading-tight text-white tracking-tight">
            Enter the <span className="text-[#C9A84C] italic">IITB</span> circle.
          </h1>
          <p className="text-white/50 text-[11px] max-w-[260px] mx-auto leading-relaxed mt-1.5">
            You're one step away from the only dating app for campus insiders.
          </p>
        </div>

        {/* ── GLASS LOGIN CARD ── */}
        <div className="px-4 pb-4 flex-shrink-0">
          <div
            className="w-full rounded-[26px] overflow-hidden border border-white/10"
            style={{
              background: 'rgba(255,255,255,0.055)',
              backdropFilter: 'blur(40px)',
              WebkitBackdropFilter: 'blur(40px)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.10)',
            }}
          >
            {/* Lane tabs */}
            <div
              className="flex"
              style={{
                borderBottom: '1px solid rgba(255,255,255,0.07)',
                background: 'rgba(255,255,255,0.025)',
              }}
            >
              {/* New Members Lane */}
              <button
                onClick={() => { setLane('signup'); setStep('email'); setError('') }}
                className="flex-1 py-3 flex flex-col items-center gap-0.5 transition-all relative"
              >
                {lane === 'signup' && (
                  <div
                    className="absolute bottom-0 left-6 right-6 h-[1.5px] rounded-full"
                    style={{ background: '#C9A84C' }}
                  />
                )}
                <div className="flex items-center gap-1.5">
                  <Sparkles className={`w-3 h-3 transition-colors ${lane === 'signup' ? 'text-[#C9A84C]' : 'text-white/25'}`} />
                  <span className={`text-[10px] font-black uppercase tracking-wider transition-colors ${lane === 'signup' ? 'text-white' : 'text-white/25'}`}>
                    New Members
                  </span>
                </div>
                <span className={`text-[8px] font-medium transition-colors ${lane === 'signup' ? 'text-white/40' : 'text-white/15'}`}>
                  First time here?
                </span>
              </button>

              <div className="w-px my-2.5" style={{ background: 'rgba(255,255,255,0.07)' }} />

              {/* Existing User Lane */}
              <button
                onClick={() => { setLane('login'); setStep('email'); setError('') }}
                className="flex-1 py-3 flex flex-col items-center gap-0.5 transition-all relative"
              >
                {lane === 'login' && (
                  <div
                    className="absolute bottom-0 left-6 right-6 h-[1.5px] rounded-full"
                    style={{ background: '#C9A84C' }}
                  />
                )}
                <div className="flex items-center gap-1.5">
                  <RotateCcw className={`w-3 h-3 transition-colors ${lane === 'login' ? 'text-[#C9A84C]' : 'text-white/25'}`} />
                  <span className={`text-[10px] font-black uppercase tracking-wider transition-colors ${lane === 'login' ? 'text-white' : 'text-white/25'}`}>
                    Existing User
                  </span>
                </div>
                <span className={`text-[8px] font-medium transition-colors ${lane === 'login' ? 'text-white/40' : 'text-white/15'}`}>
                  Welcome back
                </span>
              </button>
            </div>

            {/* Card body */}
            <div className="p-5">
              {step === 'email' ? (
                <div className="space-y-4">
                  <div className="text-center">
                    <h2 className="font-serif text-[19px] text-white leading-tight mb-1">
                      {lane === 'signup' ? 'Join the circle' : 'Welcome back'}
                    </h2>
                    <p className="text-white/40 text-[11px] leading-relaxed">
                      {lane === 'signup'
                        ? 'Create your verified IITB profile'
                        : 'Sign in with your IITB email to continue'}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-bold text-white/30 uppercase tracking-widest ml-1">
                      Institute Email
                    </label>
                    <div
                      className="relative flex items-center rounded-xl overflow-hidden border border-white/10"
                      style={{ background: 'rgba(255,255,255,0.07)' }}
                    >
                      <input
                        type="text"
                        placeholder="25bxxxx"
                        value={email}
                        onChange={(e) => {
                          const raw = e.target.value.toLowerCase()
                          const prefixOnly = raw.replace(/@.*$/, '')
                          const sanitized = prefixOnly.replace(/[^a-z0-9]/g, '').slice(0, 7)
                          setEmail(sanitized)
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && sendOTP()}
                        className="flex-1 bg-transparent py-3.5 pl-4 pr-2 text-white text-sm font-medium placeholder:text-white/18 focus:outline-none"
                      />
                      <div
                        className="flex items-center gap-1.5 pr-3 pl-3 ml-1 border-l border-white/10"
                      >
                        <span className="text-white/30 text-[11px] font-medium">@iitb.ac.in</span>
                        <Lock className="w-3 h-3 text-white/18" />
                      </div>
                    </div>
                  </div>

                  {error && (
                    <p className="text-red-400 text-[10px] font-medium px-1">{error}</p>
                  )}

                  <button
                    onClick={sendOTP}
                    disabled={sending || !email.trim()}
                    className="w-full py-3.5 rounded-xl font-bold text-[14px] text-white transition-all active:scale-[0.98] disabled:opacity-40"
                    style={{
                      background: 'linear-gradient(135deg, #7B1C1C 0%, #9B2C2C 100%)',
                      boxShadow: '0 8px 24px rgba(123,28,28,0.45)',
                    }}
                  >
                    {sending ? 'Sending code...' : lane === 'signup' ? 'Create my profile →' : 'Enter the circle →'}
                  </button>

                  <div
                    className="flex items-center gap-2 p-3 rounded-xl border border-white/7"
                    style={{ background: 'rgba(255,255,255,0.03)' }}
                  >
                    <Lock className="w-3 h-3 text-white/22 flex-shrink-0" />
                    <p className="text-[9px] text-white/30 font-medium">
                      Used only for verification. Never shown to others.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="text-center">
                    <h2 className="font-serif text-[19px] text-white leading-tight mb-1">
                      Check your inbox
                    </h2>
                    <p className="text-white/40 text-[11px] leading-relaxed">
                      6-digit code sent to{' '}
                      <span className="font-bold text-white/65">{email}@iitb.ac.in</span>
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-bold text-white/30 uppercase tracking-widest ml-1">
                      Verification Code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="000000"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      onKeyDown={(e) => e.key === 'Enter' && verifyOTP()}
                      className="w-full py-3.5 text-center text-2xl font-bold tracking-[0.34em] text-white rounded-xl border border-white/10 focus:outline-none focus:border-[#C9A84C]/40 transition-all placeholder:text-white/12"
                      style={{ background: 'rgba(255,255,255,0.07)' }}
                    />
                  </div>

                  {error && (
                    <p className="text-red-400 text-[10px] font-medium px-1">{error}</p>
                  )}

                  <button
                    onClick={verifyOTP}
                    disabled={sending || otp.length !== 6}
                    className="w-full py-3.5 rounded-xl font-bold text-[14px] text-white transition-all active:scale-[0.98] disabled:opacity-40"
                    style={{
                      background: 'linear-gradient(135deg, #7B1C1C 0%, #9B2C2C 100%)',
                      boxShadow: '0 8px 24px rgba(123,28,28,0.45)',
                    }}
                  >
                    {sending ? 'Verifying...' : 'Continue to connexa →'}
                  </button>

                  <button
                    onClick={() => { setStep('email'); setError('') }}
                    className="w-full text-white/28 text-[10px] font-bold uppercase tracking-wider hover:text-white/45 transition-colors"
                  >
                    ← Change email
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-center gap-1.5 pb-5 flex-shrink-0">
          <Lock className="w-3 h-3 text-white/20" />
          <p className="text-[9px] text-white/20 font-bold uppercase tracking-wider">
            Members-only · IIT Bombay students
          </p>
        </div>
      </div>
    </div>
  )
}
