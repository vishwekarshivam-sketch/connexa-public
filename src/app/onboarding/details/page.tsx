'use client'
import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronLeft, Lock, Sparkles, Check } from 'lucide-react'

const YEARS = ['1st', '2nd', '3rd', '4th', '5th+', 'PG']
const LOOKING_FOR = ['Friendship', 'Dating', 'Open to both']
const DEPARTMENTS = ['CSE', 'EE', 'ME', 'EP', 'ECO', 'IEOR', 'BS MATHS', 'BS CHEM', 'CHEM', 'MEMS', 'ENERGY SCIENCE', 'OTHERS']

const INTEREST_GROUPS = [
  {
    title: 'Clubs',
    subtitle: 'Cultural circles',
    options: ['Fourthwall', 'Literati', 'We Speak', 'InSync', 'SilverScreen']
  },
  {
    title: 'Tech teams',
    subtitle: 'Build-heavy',
    options: ['Team Rakshak', 'AUV IITB', 'IITB Racing', 'IITB Rocket', 'Team Shunya']
  },
  {
    title: 'NSO sports',
    subtitle: 'Hostel-ground energy',
    options: ['NSO Football', 'NSO Cricket', 'NSO Athletics', 'NSO Basketball', 'NSO Badminton', 'NSO Volleyball']
  }
]

export default function OnboardingDetails() {
  const router = useRouter()
  const [dept, setDept] = useState('')
  const [year, setYear] = useState('')
  const [lookingFor, setLookingFor] = useState('')
  const [interests, setInterests] = useState<string[]>([])
  const [bio, setBio] = useState('')
  const [toastMessage, setToastMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const supabase = createClient()
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => setToastMessage(''), 2500)
    return () => clearTimeout(timer)
  }, [toastMessage])

  function toggleInterest(t: string) {
    setInterests(prev => {
      if (prev.includes(t)) return prev.filter(x => x !== t)
      if (prev.length >= 5) {
        setToastMessage('Max 5 interests allowed')
        return prev
      }
      return [...prev, t]
    })
  }

  function Chip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`px-4 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all duration-300 border ${
          selected 
            ? 'bg-[#7B1C1C] text-white border-[#7B1C1C] shadow-lg scale-[1.02]' 
            : 'bg-black/[0.04] text-black/40 border-black/[0.03] hover:bg-black/[0.08] active:scale-95'
        }`}
      >
        <div className="flex items-center gap-1.5">
           {selected && <Check className="w-3 h-3 stroke-[3]" />}
           {label}
        </div>
      </button>
    )
  }

  async function handleFinish() {
    if (!dept || !year || !lookingFor || interests.length === 0) return
    
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setSaving(false)
      return
    }

    await supabase.from('profiles').upsert({
      id: user.id,
      department: dept,
      year,
      looking_for: lookingFor,
      interests,
      bio,
      is_visible: true,
    })

    router.push('/onboarding/prompts')
  }

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden bg-[#1A0A0A]">
       {/* Background Image with optimized blur */}
       <div className="absolute inset-0 z-0">
         <Image 
            src="/welcome/iitb-boat.webp" 
            alt="Background" 
            fill
            className="object-cover blur-[14px] scale-110 opacity-50"
         />
         <div className="absolute inset-0 bg-gradient-to-b from-[#1A0A0A]/40 via-transparent to-[#1A0A0A]/90" />
      </div>

      <header className="relative z-20 flex items-center justify-between px-6 pt-8 mb-6">
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-[10px] font-black uppercase tracking-[0.2em]">
          <Sparkles className="w-3 h-3 text-[#C9A84C]" />
          Step 2 of 4
        </div>
        <div className="font-serif text-[28px] text-white tracking-tight">connexa</div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center px-4 pb-6 overflow-hidden">
        <div className="w-full max-w-md bg-white/[0.94] backdrop-blur-3xl rounded-[40px] shadow-[0_32px_64px_rgba(0,0,0,0.5)] border border-white/30 relative flex flex-col h-full overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
          
          {/* Scrollable Content with custom styling */}
          <div ref={contentRef} className="flex-1 overflow-y-auto p-8 pt-10 scroll-smooth">
            <div className="mb-10 text-center">
              <h1 className="font-serif text-[42px] leading-none text-[#1A0A0A] mb-3">About You</h1>
              <p className="text-black/50 text-xs font-medium max-w-[240px] mx-auto leading-relaxed">Let's craft a profile that truly feels like you on campus.</p>
            </div>

            <div className="space-y-10 pb-4">
              {/* Department */}
              <div className="space-y-4">
                <label className="text-[10px] font-black text-black/30 uppercase tracking-[0.25em] ml-1 flex items-center gap-2">
                   Department
                   {dept && <div className="h-1 w-1 rounded-full bg-[#7B1C1C]" />}
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {DEPARTMENTS.map(d => <Chip key={d} label={d} selected={dept === d} onClick={() => setDept(d)} />)}
                </div>
              </div>

              {/* Year */}
              <div className="space-y-4">
                <label className="text-[10px] font-black text-black/30 uppercase tracking-[0.25em] ml-1 flex items-center gap-2">
                   Year of Study
                   {year && <div className="h-1 w-1 rounded-full bg-[#7B1C1C]" />}
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {YEARS.map(y => <Chip key={y} label={y} selected={year === y} onClick={() => setYear(y)} />)}
                </div>
              </div>

              {/* Looking For */}
              <div className="space-y-4">
                <label className="text-[10px] font-black text-black/30 uppercase tracking-[0.25em] ml-1 flex items-center gap-2">
                   Looking For
                   {lookingFor && <div className="h-1 w-1 rounded-full bg-[#7B1C1C]" />}
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {LOOKING_FOR.map(l => <Chip key={l} label={l} selected={lookingFor === l} onClick={() => setLookingFor(l)} />)}
                </div>
              </div>

              {/* Interests */}
              <div className="space-y-6">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[10px] font-black text-black/30 uppercase tracking-[0.25em] flex items-center gap-2">
                     Interests
                     <div className="h-1 w-1 rounded-full bg-[#7B1C1C]" />
                  </label>
                  <span className="text-[10px] font-black text-white bg-[#7B1C1C] px-3 py-1 rounded-full shadow-md">{interests.length}/5</span>
                </div>
                
                <div className="space-y-4">
                  {INTEREST_GROUPS.map(group => (
                    <div key={group.title} className="bg-black/[0.03] rounded-[28px] p-6 border border-black/[0.02]">
                      <div className="mb-4">
                        <p className="text-[15px] font-black text-black/80">{group.title}</p>
                        <p className="text-[10px] text-black/40 font-bold uppercase tracking-wider">{group.subtitle}</p>
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        {group.options.map(option => (
                          <Chip
                            key={option}
                            label={option}
                            selected={interests.includes(option)}
                            onClick={() => toggleInterest(option)}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bio */}
              <div className="space-y-4">
                <label className="text-[10px] font-black text-black/30 uppercase tracking-[0.25em] ml-1 flex items-center gap-2">
                   Bio
                   {bio.length > 0 && <div className="h-1 w-1 rounded-full bg-[#7B1C1C]" />}
                </label>
                <textarea
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                  placeholder="Share something unique about yourself..."
                  maxLength={200}
                  rows={4}
                  className="w-full bg-black/[0.04] border border-black/[0.03] rounded-[24px] p-6 text-black text-[15px] font-bold focus:bg-white focus:ring-4 focus:ring-[#7B1C1C]/10 transition-all placeholder:text-black/10 resize-none"
                />
                <div className="flex justify-between items-center px-2">
                   <p className="text-[9px] text-black/30 font-black uppercase tracking-widest">Keep it short & sweet</p>
                   <p className={`text-[10px] font-black ${bio.length === 200 ? 'text-[#7B1C1C]' : 'text-black/30'}`}>{bio.length}/200</p>
                </div>
              </div>
            </div>
          </div>

          {/* Fixed Footer with premium button */}
          <div className="p-8 pt-4 bg-white/80 backdrop-blur-xl border-t border-black/[0.05] z-30">
            <button
              onClick={handleFinish}
              disabled={!dept || !year || !lookingFor || interests.length === 0 || saving}
              className="w-full py-5 rounded-2xl bg-gradient-to-r from-[#7B1C1C] to-[#9B2C2C] text-white font-black text-[16px] uppercase tracking-widest shadow-[0_16px_32px_rgba(123,28,28,0.3)] active:scale-[0.98] transition-all disabled:opacity-40 disabled:shadow-none duration-300"
            >
              {saving ? 'Creating Profile...' : 'Next: Prompts'}
            </button>
            <div className="mt-4 flex items-center justify-center gap-2 opacity-30">
               <Lock className="w-3 h-3" />
               <p className="text-[9px] font-black uppercase tracking-[0.2em]">Verified IITB Connection</p>
            </div>
          </div>

        </div>

        {/* Improved Toast */}
        {toastMessage && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[100] animate-in fade-in zoom-in duration-300">
             <div className="bg-[#1A0A0A] text-white px-8 py-4 rounded-[20px] text-xs font-black uppercase tracking-[0.2em] shadow-2xl border border-white/10 flex items-center gap-3">
                <Sparkles className="w-4 h-4 text-[#C9A84C]" />
                {toastMessage}
             </div>
          </div>
        )}
      </main>
    </div>
  )
}
