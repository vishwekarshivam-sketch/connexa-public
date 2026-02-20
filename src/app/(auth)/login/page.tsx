'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const campusShots = [
  {
    title: 'Main Building',
    imageUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Main%20building%20in%20IIT%20Bombay.jpg'
  },
  {
    title: 'Main Gate',
    imageUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/MainGateIITB.JPG'
  },
  {
    title: 'Convocation Hall',
    imageUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/IITBConvocationHall.JPG'
  },
  {
    title: 'Powai Lake',
    imageUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Powai%20lake%20iit%20bombay.jpg'
  },
  {
    title: 'Campus Hostels',
    imageUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Hostel%2018%20in%20IIT%20Bombay.jpg'
  }
]

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<'email' | 'otp'>('email')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const supabase = createClient()
  const router = useRouter()

  // If already logged in, redirect immediately
  useEffect(() => {
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession()
      const session = data.session
      if (session) {
        checkProfileAndRedirect(session.user.id)
      } else {
        setLoading(false)
      }
    }

    loadSession()
  }, [])

  async function checkProfileAndRedirect(userId: string) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, name')
      .eq('id', userId)
      .maybeSingle()

    if (profile?.name) {
      router.replace('/discover')
    } else {
      router.replace('/onboarding/photos')
    }
  }

  async function sendOTP() {
    setError('')
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail.endsWith('@iitb.ac.in')) {
      setError('Please use your @iitb.ac.in email address')
      return
    }
    setEmail(normalizedEmail)
    setSending(true)
    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: { shouldCreateUser: true }
    })
    if (error) setError(error.message)
    else setStep('otp')
    setSending(false)
  }

  async function verifyOTP() {
    setError('')
    if (otp.length !== 6) {
      setError('Please enter the 6-digit code.')
      return
    }
    setSending(true)
    const { data, error } = await supabase.auth.verifyOtp({
      email, token: otp, type: 'email'
    })
    if (error) {
      setError('Invalid code. Please try again.')
      setSending(false)
      return
    }
    await checkProfileAndRedirect(data.user!.id)
  }

  if (loading) return (
    <div className="auth-shell min-h-screen flex items-center justify-center auth-shell-collage">
      <div className="text-center relative z-10">
        <div className="font-serif text-4xl mb-2 tracking-tight">connexa</div>
        <p className="text-sm auth-muted">Loading campus vibes...</p>
      </div>
    </div>
  )

  return (
    <div className="auth-shell auth-shell-collage min-h-screen flex flex-col px-4 pb-8 pt-6">
      <header className="relative z-20 flex items-center justify-between mb-4 px-1">
        <Link href="/" className="auth-link auth-link-hero text-[11px] uppercase tracking-[0.22em]">
          Back home
        </Link>
        <div className="font-serif text-[34px] leading-none tracking-tight">connexa</div>
      </header>

      <section className="auth-collage-hero relative z-10">
        <div className="auth-collage-grid">
          {campusShots.map((shot, index) => (
            <figure key={shot.title} className={`auth-collage-tile auth-collage-tile-${index + 1}`}>
              <img src={shot.imageUrl} alt={`${shot.title}, IIT Bombay`} className="auth-collage-image" loading="lazy" />
              <figcaption>{shot.title}</figcaption>
            </figure>
          ))}
        </div>
        <div className="auth-collage-fade" />
        <div className="auth-collage-copy">
          <p className="auth-collage-overline">IIT Bombay only</p>
          <h1 className="font-serif">Find your person on campus.</h1>
        </div>
      </section>

      <main className="relative z-30 -mt-10">
        <section className="auth-card auth-card-collage w-full">
          <div className="auth-chip-row">
            <span className={`auth-chip ${step === 'email' ? 'is-active' : ''}`}>Email</span>
            <span className={`auth-chip ${step === 'otp' ? 'is-active' : ''}`}>Verify</span>
          </div>

          {step === 'otp' && (
            <button
              onClick={() => {
                setStep('email')
                setOtp('')
                setError('')
              }}
              className="auth-link text-sm mb-6"
            >
              Back
            </button>
          )}

          {step === 'email' ? (
            <>
              <div className="mb-6">
                <h2 className="font-serif auth-title">Sign in to Connexa</h2>
                <p className="auth-muted text-sm leading-relaxed mt-2">
                  Your IITB email unlocks a verified and curated dating experience.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <label className="auth-label" htmlFor="email">Institute Email</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendOTP()}
                  placeholder="yourname@iitb.ac.in"
                  className="auth-input"
                />
                {error && <p className="auth-error">{error}</p>}
                <button
                  onClick={sendOTP}
                  disabled={sending || !email.trim()}
                  className="auth-btn"
                >
                  {sending ? 'Sending code...' : 'Send verification code'}
                </button>
              </div>

              <div className="auth-note mt-5">
                Your email is used only for verification and never shown publicly.
              </div>
            </>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="font-serif auth-title">Check your inbox</h2>
                <p className="auth-muted text-sm mt-3">
                  Enter the code sent to <span className="font-semibold auth-email-highlight">{email}</span>.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <label className="auth-label" htmlFor="otp">Verification Code</label>
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  onKeyDown={e => e.key === 'Enter' && verifyOTP()}
                  className="auth-input auth-input-otp"
                  placeholder="000000"
                />
                {error && <p className="auth-error">{error}</p>}
                <button
                  onClick={verifyOTP}
                  disabled={sending || otp.length !== 6}
                  className="auth-btn"
                >
                  {sending ? 'Verifying...' : 'Verify and continue'}
                </button>
              </div>
            </>
          )}
        </section>
      </main>

      <footer className="relative z-30 text-center text-xs auth-footer-copy mt-5">
        Members-only access for IIT Bombay students.
      </footer>
    </div>
  )
}
