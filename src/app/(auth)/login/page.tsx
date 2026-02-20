'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronLeft, Lock } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<'email' | 'otp'>('email')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const supabase = createClient()
  const router = useRouter()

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
      router.replace('/onboarding/details')
    }
  }

  async function sendOTP() {
    setError('')
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail.endsWith('@iitb.ac.in')) {
      setError('Please use your @iitb.ac.in email address')
      return
    }
    const emailPrefix = normalizedEmail.split('@')[0]
    setEmail(emailPrefix)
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
      email: `${email}@iitb.ac.in`, token: otp, type: 'email'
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
        <p className="text-sm auth-muted text-white/60">Loading campus vibes...</p>
      </div>
    </div>
  )

  return (
    <div className="auth-shell min-h-screen flex flex-col relative overflow-hidden bg-[#1A0A0A]">
      <div className="absolute inset-0 z-0">
        <Image
          src="/welcome/iitb-boat.webp"
          alt="IIT Bombay background"
          fill
          className="object-cover blur-[8px] scale-110 opacity-45"
        />
        <div className="absolute inset-0 bg-black/48" />
      </div>

      <header className="relative z-20 flex items-center justify-between px-6 pt-7">
        <Link href="/" className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 text-black shadow-lg hover:bg-white transition-all">
          <ChevronLeft className="w-4 h-4 stroke-[3]" />
          <span className="text-[11px] font-black uppercase tracking-widest">Back Home</span>
        </Link>
        <div className="font-serif text-[28px] text-white tracking-tight">connexa</div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center px-6 overflow-y-auto pb-12 pt-3">
        <div className="w-full max-w-md mb-5 rounded-[28px] overflow-hidden border border-white/20 shadow-[0_20px_38px_rgba(0,0,0,0.36)]">
          <div className="relative h-[190px]">
            <Image src="/welcome/iitb-5.jpg" alt="IIT Bombay" fill className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/35 to-transparent" />
            <div className="absolute left-4 right-4 bottom-4">
              <p className="m-0 text-[10px] font-semibold tracking-[0.16em] uppercase text-[#f3d07a]">Verified IIT Bombay</p>
              <h1 className="m-0 mt-1 font-serif text-[34px] leading-none tracking-tight text-white">Enter Connexa</h1>
            </div>
          </div>
        </div>

        <div className="w-full max-w-md bg-white/90 backdrop-blur-2xl rounded-[30px] p-6 border border-white/25 shadow-[0_20px_44px_rgba(0,0,0,0.32)]">
          <div className="flex items-center justify-center gap-2 mb-6">
            <span className={`px-4 py-1.5 rounded-full text-[10px] font-bold tracking-[0.15em] uppercase ${step === 'email' ? 'bg-[#7B1C1C] text-white' : 'bg-black/5 text-black/40'}`}>
              Email
            </span>
            <span className={`px-4 py-1.5 rounded-full text-[10px] font-bold tracking-[0.15em] uppercase ${step === 'otp' ? 'bg-[#7B1C1C] text-white' : 'bg-black/5 text-black/40'}`}>
              Verify
            </span>
          </div>

          {step === 'email' ? (
            <section className="space-y-5">
              <div className="text-center">
                <h2 className="font-serif text-[29px] leading-tight text-black mb-1">Sign in with IITB email</h2>
                <p className="text-black/55 text-xs leading-relaxed">
                  Keep your profile exclusive to verified campus members.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-black/45 uppercase tracking-[0.18em] ml-1">Institute Email</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="yourname"
                    value={email}
                    onChange={(e) => setEmail(e.target.value.split('@')[0])}
                    onKeyDown={(e) => e.key === 'Enter' && sendOTP()}
                    className="w-full bg-black/5 rounded-2xl py-3.5 pl-4 pr-[112px] text-black text-sm font-medium outline-none ring-0 border border-black/5 focus:border-[#7B1C1C]/20 focus:bg-black/[0.04] transition-all placeholder:text-black/25"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2 pl-3 border-l border-black/10">
                    <span className="text-black/40 text-[13px] font-medium">@iitb.ac.in</span>
                    <Lock className="w-3.5 h-3.5 text-black/20" />
                  </div>
                </div>
              </div>

              {error && <p className="text-red-600 text-[11px] font-medium px-1">{error}</p>}

              <button
                onClick={sendOTP}
                disabled={sending || !email.trim()}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#7B1C1C] to-[#9B2C2C] text-white font-bold text-[14px] shadow-[0_12px_24px_rgba(123,28,28,0.3)] active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {sending ? 'Sending code...' : 'Send verification code'}
              </button>

              <div className="flex items-center gap-2 rounded-2xl border border-black/10 bg-black/[0.03] px-3 py-2.5">
                <Lock className="w-3.5 h-3.5 text-black/35" />
                <p className="m-0 text-[11px] text-black/55">Email is only for verification and never shown publicly.</p>
              </div>
            </section>
          ) : (
            <section className="space-y-5">
              <div className="text-center">
                <h2 className="font-serif text-[29px] leading-tight text-black mb-1">Enter 6-digit code</h2>
                <p className="text-black/55 text-xs leading-relaxed">
                  We sent it to <span className="font-semibold text-black">{email}@iitb.ac.in</span>
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-black/45 uppercase tracking-[0.18em] ml-1">Verification Code</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  onKeyDown={(e) => e.key === 'Enter' && verifyOTP()}
                  className="w-full bg-black/5 rounded-2xl py-3.5 text-center text-2xl font-bold tracking-[0.34em] text-black outline-none ring-0 border border-black/5 focus:border-[#7B1C1C]/20 focus:bg-black/[0.04] transition-all placeholder:text-black/15"
                />
              </div>

              {error && <p className="text-red-600 text-[11px] font-medium px-1">{error}</p>}

              <button
                onClick={verifyOTP}
                disabled={sending || otp.length !== 6}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#7B1C1C] to-[#9B2C2C] text-white font-bold text-[14px] shadow-[0_12px_24px_rgba(123,28,28,0.3)] active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {sending ? 'Verifying...' : 'Continue'}
              </button>

              <button
                onClick={() => {
                  setStep('email')
                  setError('')
                }}
                className="w-full text-black/45 text-xs font-bold uppercase tracking-[0.14em] hover:text-black/65 transition-colors"
              >
                Change Email
              </button>
            </section>
          )}
        </div>
      </main>
    </div>
  )
}
