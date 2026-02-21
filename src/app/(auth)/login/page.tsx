'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { ChevronLeft, Heart, Lock } from 'lucide-react'

type Lane = 'signup' | 'login'
type Step = 'email' | 'otp'

const SLIDES = [
  {
    src: '/bombay-campus-pics/boat-house.webp',
    alt: 'Boat House IIT Bombay',
    caption: 'Your next cafe date might be here',
  },
  {
    src: '/bombay-campus-pics/h1.webp',
    alt: 'Hostel H1 IIT Bombay',
    caption: 'A random walk in campus can become your best memory',
  },
  {
    src: '/bombay-campus-pics/happy-prince.webp',
    alt: 'Happy Prince IIT Bombay',
    caption: 'Maybe your person is one swipe away',
  },
  {
    src: '/bombay-campus-pics/boat-house-2.webp',
    alt: 'Powai side IIT Bombay',
    caption: 'From Powai sunsets to post-lecture chai dates',
  },
  {
    src: '/bombay-campus-pics/h1-2.webp',
    alt: 'Hostel corridor IIT Bombay',
    caption: 'The IITB circle is waiting for your story',
  },
]

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<Step>('email')
  const [lane, setLane] = useState<Lane>('signup')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [slide, setSlide] = useState(0)

  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlide((prev) => (prev + 1) % SLIDES.length)
    }, 3600)
    return () => window.clearInterval(timer)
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
  }, [supabase])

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

  function normalizePrefix(raw: string): string {
    return raw.trim().toLowerCase().replace(/@iitb\.ac\.in$/, '')
  }

  async function sendOTP() {
    setError('')
    const emailPrefix = normalizePrefix(email)
    if (!/^25b[0-9]{4}$/.test(emailPrefix)) {
      setError('Only freshers can login: use 25Bxxxx@iitb.ac.in')
      return
    }

    setEmail(emailPrefix)
    setSending(true)

    const { error: authError } = await supabase.auth.signInWithOtp({
      email: `${emailPrefix}@iitb.ac.in`,
      options: { shouldCreateUser: lane === 'signup' },
    })

    if (authError) {
      const message = authError.message.toLowerCase()
      if (message.includes('rate limit') || message.includes('security purposes')) {
        setError('Too many OTP requests. Wait 60 seconds and try again.')
      } else {
        setError(authError.message)
      }
    } else {
      setStep('otp')
    }

    setSending(false)
  }

  async function verifyOTP() {
    setError('')
    if (otp.length !== 6) {
      setError('Please enter the 6-digit code.')
      return
    }

    setSending(true)
    const emailPrefix = normalizePrefix(email)

    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      email: `${emailPrefix}@iitb.ac.in`,
      token: otp,
      type: 'email',
    })

    if (verifyError) {
      const lower = verifyError.message.toLowerCase()
      setError(lower.includes('expired') ? 'OTP expired. Please request a new one.' : 'Invalid code. Please try again.')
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

  const currentSlide = useMemo(() => SLIDES[slide], [slide])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#1A0A0A] flex items-center justify-center">
        <div className="font-serif text-white text-4xl tracking-tight">connexa</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#1A0A0A] text-white flex flex-col">
      <section className="relative w-full h-[35vh] min-h-[250px] overflow-hidden">
        {SLIDES.map((item, idx) => (
          <div
            key={item.src}
            className="absolute inset-0 transition-opacity duration-700"
            style={{ opacity: idx === slide ? 1 : 0 }}
          >
            <Image src={item.src} alt={item.alt} fill priority={idx === 0} className="object-cover" />
          </div>
        ))}

        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/70" />

        <div className="absolute top-0 left-0 right-0 z-20 px-4 pt-8 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-[11px] font-bold uppercase tracking-[0.13em] no-underline"
            style={{
              color: '#fff5ea',
              border: '1px solid rgba(255,255,255,0.3)',
              background: 'rgba(255,255,255,0.12)',
              backdropFilter: 'blur(12px)',
              boxShadow: '0 8px 20px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.2)',
            }}
          >
            <ChevronLeft size={14} /> Back Home
          </Link>

          <div className="font-display-premium text-[34px] leading-none tracking-tight">connexa</div>
        </div>

        <div
          className="absolute bottom-0 left-0 right-0 z-20 px-4 py-3 flex items-center justify-between gap-3"
          style={{
            borderTop: '1px solid rgba(255,255,255,0.2)',
            background: 'rgba(255,255,255,0.12)',
            backdropFilter: 'blur(14px)',
          }}
        >
          <p className="m-0 text-sm text-white/95">{currentSlide.caption}</p>
          <div className="flex items-center gap-1.5">
            {SLIDES.map((_, idx) => (
              <span
                key={idx}
                className="rounded-full"
                style={{
                  width: idx === slide ? 16 : 6,
                  height: 6,
                  background: idx === slide ? '#fff4ea' : 'rgba(255,244,234,0.45)',
                  transition: 'all 0.25s ease',
                }}
              />
            ))}
          </div>
        </div>
      </section>

      <div className="flex-1 px-4 pt-5 pb-5">
        <div className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#f1cf7f]">
          <Heart size={12} fill="currentColor" /> Verified IIT Bombay only
        </div>

        <div className="text-center mt-4">
          <h1 className="m-0 font-display-premium text-[46px] leading-[0.95]">Enter the IITB circle.</h1>
          <p className="m-0 mt-2 text-sm text-white/70 max-w-[320px] mx-auto leading-relaxed">
            You&apos;re one step away from the only dating app for campus insiders.
          </p>
        </div>

        <section
          className="mt-5 rounded-[26px] p-4"
          style={{
            border: '1px solid rgba(255,255,255,0.24)',
            background: 'linear-gradient(156deg, rgba(255,248,241,0.9), rgba(255,233,217,0.76))',
            backdropFilter: 'blur(18px)',
            boxShadow: '0 20px 36px rgba(0,0,0,0.3)',
          }}
        >
          <div className="flex items-center gap-1.5 p-1.5 rounded-2xl" style={{ background: 'rgba(0,0,0,0.05)' }}>
            <button
              type="button"
              onClick={() => {
                setLane('signup')
                setStep('email')
                setError('')
              }}
              className={`flex-1 px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-[0.12em] ${lane === 'signup' ? 'bg-[#7B1C1C] text-white' : 'text-black/45'}`}
            >
              🆕 New Members Lane
            </button>
            <button
              type="button"
              onClick={() => {
                setLane('login')
                setStep('email')
                setError('')
              }}
              className={`flex-1 px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-[0.12em] ${lane === 'login' ? 'bg-[#7B1C1C] text-white' : 'text-black/45'}`}
            >
              🔄 Back
            </button>
          </div>

          {step === 'email' ? (
            <div className="mt-5 space-y-4">
              <div>
                <p className="m-0 text-[10px] font-bold uppercase tracking-[0.18em] text-black/40">
                  {lane === 'signup' ? 'New members' : 'Existing users'}
                </p>
                <h2 className="m-0 mt-1 font-display-premium text-[38px] leading-none text-[#2a1515]">
                  {lane === 'signup' ? 'Join the circle' : 'Welcome back'}
                </h2>
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder="25bxxxx"
                  value={email}
                  onChange={(e) => {
                    const raw = e.target.value.toLowerCase()
                    const prefix = raw.replace(/@.*$/, '').replace(/[^a-z0-9]/g, '').slice(0, 7)
                    setEmail(prefix)
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && sendOTP()}
                  className="w-full rounded-2xl py-3.5 pl-4 pr-[110px] text-sm text-[#2a1515] border border-black/10 outline-none"
                  style={{ background: 'rgba(0,0,0,0.05)' }}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-black/45">
                  @iitb.ac.in
                </div>
              </div>

              {error && <p className="m-0 text-[11px] text-red-700 font-medium">{error}</p>}

              <button
                onClick={sendOTP}
                disabled={sending || !email.trim()}
                className="w-full py-3.5 rounded-2xl text-white font-bold text-[14px] disabled:opacity-50"
                style={{ background: 'linear-gradient(136deg, #7B1C1C, #9B2C2C)', boxShadow: '0 10px 20px rgba(123,28,28,0.3)' }}
              >
                {sending ? 'Sending code...' : lane === 'signup' ? 'Create my profile →' : 'Enter the circle →'}
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div>
                <p className="m-0 text-[10px] font-bold uppercase tracking-[0.18em] text-black/40">Verification</p>
                <h2 className="m-0 mt-1 font-display-premium text-[38px] leading-none text-[#2a1515]">Enter code</h2>
              </div>

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onKeyDown={(e) => e.key === 'Enter' && verifyOTP()}
                className="w-full rounded-2xl py-3.5 px-4 text-center text-2xl tracking-[0.32em] text-[#2a1515] border border-black/10 outline-none"
                style={{ background: 'rgba(0,0,0,0.05)' }}
              />

              {error && <p className="m-0 text-[11px] text-red-700 font-medium">{error}</p>}

              <button
                onClick={verifyOTP}
                disabled={sending || otp.length !== 6}
                className="w-full py-3.5 rounded-2xl text-white font-bold text-[14px] disabled:opacity-50"
                style={{ background: 'linear-gradient(136deg, #7B1C1C, #9B2C2C)', boxShadow: '0 10px 20px rgba(123,28,28,0.3)' }}
              >
                {sending ? 'Verifying...' : 'Continue →'}
              </button>

              <button
                onClick={() => {
                  setStep('email')
                  setError('')
                }}
                className="w-full text-[10px] font-bold uppercase tracking-[0.14em] text-black/45"
              >
                Change email
              </button>
            </div>
          )}

          <div className="mt-4 flex items-center gap-2 text-[11px] text-black/55">
            <Lock size={13} /> Verified IITB only
          </div>
        </section>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
          <Lock size={12} /> Members-only • IITB students
        </div>
      </div>
    </div>
  )
}
