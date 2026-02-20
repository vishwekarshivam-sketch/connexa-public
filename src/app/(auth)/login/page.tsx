'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronLeft, Heart, Lock } from 'lucide-react'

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
      const fullEmail = email.includes('@') ? normalizedEmail : `${normalizedEmail}@iitb.ac.in`
      if (!fullEmail.endsWith('@iitb.ac.in')) {
         setError('Please use your @iitb.ac.in email address')
         return
      }
    }
    const emailPrefix = normalizedEmail.split('@')[0]
    setEmail(emailPrefix)
    setSending(true)
    const { error } = await supabase.auth.signInWithOtp({
      email: `${emailPrefix}@iitb.ac.in`,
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
    <div className="auth-shell min-h-screen flex items-center justify-center">
      <div className="text-center relative z-10 text-white font-serif text-4xl">connexa</div>
    </div>
  )

  return (
    <div className="auth-shell min-h-screen flex flex-col relative overflow-hidden bg-[#1A0A0A]">
      {/* Background Blur Image */}
      <div className="absolute inset-0 z-0">
         <Image 
            src="/welcome/iitb-boat.webp" 
            alt="Background" 
            fill
            className="object-cover blur-[10px] scale-110 opacity-40"
         />
         <div className="absolute inset-0 bg-black/40" />
      </div>

      <header className="relative z-20 flex items-center justify-between px-6 pt-8">
        <Link href="/" className="flex items-center gap-2 px-4 py-2 rounded-full bg-white text-black shadow-lg hover:bg-white/90 transition-all">
          <ChevronLeft className="w-4 h-4 stroke-[3]" />
          <span className="text-[11px] font-black uppercase tracking-widest">Back Home</span>
        </Link>
        <div className="font-serif text-[28px] text-white tracking-tight">connexa</div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center px-6 overflow-y-auto pb-12 pt-2">
        {/* Slanted Image Tiles */}
        <div className="relative w-full h-[240px] mt-2 mb-6">
           {/* Tile 1: Main Building */}
           <div className="absolute top-0 left-[-5%] w-[55%] h-[160px] rounded-[24px] overflow-hidden border border-white/30 shadow-2xl rotate-[-6deg] z-10">
              <Image src="/welcome/iitb-5.jpg" alt="Main Building" fill className="object-cover" />
              <div className="absolute bottom-3 left-4 text-[9px] font-bold text-white uppercase tracking-wider drop-shadow-md">Main Building</div>
           </div>

           {/* Tile 2: Hostel 1 */}
           <div className="absolute top-6 right-[-10%] w-[46%] h-[150px] rounded-[24px] overflow-hidden border border-white/30 shadow-2xl rotate-[8deg] z-10">
              <Image src="/welcome/h1-iitb.webp" alt="Hostel 1" fill className="object-cover" />
              <div className="absolute bottom-3 right-4 text-[9px] font-bold text-white uppercase tracking-wider drop-shadow-md">Hostel 1</div>
           </div>

           {/* Tile 3: Convocation Hall (Center) */}
           <div className="absolute bottom-4 left-[15%] w-[70%] h-[160px] rounded-[28px] overflow-hidden border border-white/40 shadow-2xl rotate-[-2deg] z-20">
              <Image src="/welcome/iitb-4.jpg" alt="Convocation Hall" fill className="object-cover" />
              <div className="absolute bottom-4 left-5 text-[10px] font-bold text-white uppercase tracking-widest drop-shadow-md">Convocation Hall</div>
           </div>
        </div>

        {/* Verification Badge */}
        <div className="flex items-center gap-2 mb-4">
           <div className="h-px w-6 bg-white/20" />
           <div className="flex items-center gap-1.5 text-white/80 text-[10px] uppercase font-bold tracking-[0.2em]">
              <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center border border-white/20">
                <Heart className="w-2.5 h-2.5 text-white fill-white" />
              </div>
              Verified IIT Bombay Only
           </div>
           <div className="h-px w-6 bg-white/20" />
        </div>

        {/* Hero Text */}
        <div className="text-center space-y-2 mb-8">
           <h1 className="font-serif text-[38px] leading-tight text-white tracking-tight">
              Enter the <span className="text-[#C9A84C] italic">IITB</span> circle.
           </h1>
           <p className="text-white/70 text-sm max-w-[280px] mx-auto leading-relaxed">
              You're one step away from the only dating app for campus insiders.
           </p>
        </div>

        {/* Login Card */}
        <div className="w-full max-w-md bg-white/90 backdrop-blur-2xl rounded-[32px] p-8 shadow-[0_24px_48px_rgba(0,0,0,0.4)] border border-white/20 relative overflow-hidden">
           {/* Tabs */}
           <div className="flex gap-1.5 p-1.5 bg-black/5 rounded-full w-fit mb-8 mx-auto">
              <div 
                className={`px-6 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all ${step === 'email' ? 'bg-[#7B1C1C] text-white shadow-lg' : 'text-black/40'}`}
              >
                Email
              </div>
              <div 
                className={`px-6 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all ${step === 'otp' ? 'bg-[#7B1C1C] text-white shadow-lg' : 'text-black/40'}`}
              >
                Verify
              </div>
           </div>

           {step === 'email' ? (
             <div className="space-y-6">
                <div className="text-center">
                   <h2 className="font-serif text-[28px] text-black leading-tight mb-2">Sign in to Connexa</h2>
                   <p className="text-black/50 text-xs leading-relaxed">
                      Use your IITB email to unlock a verified and curated dating experience.
                   </p>
                </div>

                <div className="space-y-4">
                   <div className="space-y-2">
                      <label className="text-[10px] font-bold text-black/40 uppercase tracking-widest ml-1">Institute Email</label>
                      <div className="relative group">
                        <input 
                           type="text" 
                           placeholder="yourname"
                           value={email}
                           onChange={(e) => setEmail(e.target.value.split('@')[0])}
                           onKeyDown={(e) => e.key === 'Enter' && sendOTP()}
                           className="w-full bg-black/5 border-none rounded-2xl py-4 pl-5 pr-[110px] text-black text-sm font-medium focus:ring-2 focus:ring-[#7B1C1C]/20 transition-all placeholder:text-black/20"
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
                      className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#7B1C1C] to-[#9B2C2C] text-white font-bold text-[15px] shadow-[0_12px_24px_rgba(123,28,28,0.3)] active:scale-[0.98] transition-all disabled:opacity-50"
                   >
                      {sending ? 'Sending...' : 'Verify & enter'}
                   </button>
                </div>

                <div className="pt-2">
                   <div className="w-full h-px bg-black/5 mb-6 flex justify-center">
                      <span className="bg-white/90 px-4 -mt-[10px] text-[10px] font-bold text-black/30 uppercase tracking-[0.2em]">Step 1 of 2</span>
                   </div>
                   <div className="flex items-center gap-3 bg-black/5 p-4 rounded-2xl border border-black/5">
                      <Lock className="w-4 h-4 text-black/30" />
                      <p className="text-[11px] text-black/50 font-medium">Used only for verification. Never shown.</p>
                   </div>
                </div>
             </div>
           ) : (
             <div className="space-y-6">
                <div className="text-center">
                   <h2 className="font-serif text-[28px] text-black leading-tight mb-2">Check your inbox</h2>
                   <p className="text-black/50 text-xs leading-relaxed">
                      Enter the 6-digit code sent to <span className="font-bold text-black">{email}@iitb.ac.in</span>
                   </p>
                </div>

                <div className="space-y-4">
                   <div className="space-y-2">
                      <label className="text-[10px] font-bold text-black/40 uppercase tracking-widest ml-1">Verification Code</label>
                      <input 
                         type="text" 
                         inputMode="numeric"
                         maxLength={6}
                         placeholder="000000"
                         value={otp}
                         onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                         onKeyDown={(e) => e.key === 'Enter' && verifyOTP()}
                         className="w-full bg-black/5 border-none rounded-2xl py-4 text-center text-2xl font-bold tracking-[0.34em] text-black focus:ring-2 focus:ring-[#7B1C1C]/20 transition-all placeholder:text-black/10"
                      />
                   </div>

                   {error && <p className="text-red-600 text-[11px] font-medium px-1">{error}</p>}

                   <button 
                      onClick={verifyOTP}
                      disabled={sending || otp.length !== 6}
                      className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#7B1C1C] to-[#9B2C2C] text-white font-bold text-[15px] shadow-[0_12px_24px_rgba(123,28,28,0.3)] active:scale-[0.98] transition-all disabled:opacity-50"
                   >
                      {sending ? 'Verifying...' : 'Continue to Connexa'}
                   </button>

                   <button 
                     onClick={() => {
                        setStep('email')
                        setError('')
                     }}
                     className="w-full text-black/40 text-xs font-bold uppercase tracking-wider hover:text-black/60 transition-colors"
                   >
                     Change Email
                   </button>
                </div>
             </div>
           )}
        </div>

        <footer className="mt-8 flex items-center gap-2 opacity-60">
           <Lock className="w-3.5 h-3.5 text-white" />
           <p className="text-[10px] text-white font-bold uppercase tracking-wider">
              Members-only access for IIT Bombay students
           </p>
        </footer>
      </main>
    </div>
  )
}
