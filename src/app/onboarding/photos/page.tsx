'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type StarRole = 'anchor' | 'balance' | 'triangle' | 'orbit'
type SignKey =
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpio'
  | 'sagittarius'
  | 'capricorn'
  | 'aquarius'
  | 'pisces'

type Star = {
  name: string
  x: number
  y: number
  role: StarRole
}

type SignDef = {
  name: string
  sanskrit: string
  symbol: string
  constellation: string
  compat: { sign: SignKey; score: number }
  stars: Star[]
  lines: Array<[number, number]>
}

const MIN_YEAR = 1990
const MAX_YEAR = 2007
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const ROLE_LABEL: Record<StarRole, string> = {
  anchor: 'Anchor',
  balance: 'Balance',
  triangle: 'Structure',
  orbit: 'Orbit',
}

const SIGNS: Record<SignKey, SignDef> = {
  aries: {
    name: 'Aries',
    sanskrit: 'Mesha',
    symbol: '\u2648\ufe0e',
    constellation: 'Arietis',
    compat: { sign: 'leo', score: 82 },
    stars: [
      { name: 'Hamal', x: 38, y: 44, role: 'anchor' },
      { name: 'Botein', x: 74, y: 56, role: 'balance' },
      { name: 'Sheratan', x: 54, y: 38, role: 'triangle' },
      { name: 'Mesarthim', x: 63, y: 33, role: 'orbit' },
      { name: 'Lilii Borea', x: 21, y: 30, role: 'orbit' },
    ],
    lines: [[0, 2], [2, 1], [0, 4], [2, 3]],
  },
  taurus: {
    name: 'Taurus',
    sanskrit: 'Vrishabha',
    symbol: '\u2649\ufe0e',
    constellation: 'Tauri',
    compat: { sign: 'virgo', score: 88 },
    stars: [
      { name: 'Aldebaran', x: 42, y: 54, role: 'anchor' },
      { name: 'Elnath', x: 18, y: 18, role: 'balance' },
      { name: 'Zeta Tauri', x: 22, y: 32, role: 'triangle' },
      { name: 'Ain', x: 54, y: 44, role: 'orbit' },
      { name: 'Alcyone', x: 74, y: 30, role: 'orbit' },
    ],
    lines: [[0, 2], [2, 1], [0, 3], [3, 4]],
  },
  gemini: {
    name: 'Gemini',
    sanskrit: 'Mithuna',
    symbol: '\u264a\ufe0e',
    constellation: 'Geminorum',
    compat: { sign: 'libra', score: 79 },
    stars: [
      { name: 'Pollux', x: 64, y: 20, role: 'anchor' },
      { name: 'Propus', x: 23, y: 74, role: 'balance' },
      { name: 'Castor', x: 56, y: 13, role: 'triangle' },
      { name: 'Alhena', x: 67, y: 56, role: 'orbit' },
      { name: 'Tejat', x: 30, y: 66, role: 'orbit' },
    ],
    lines: [[0, 2], [0, 3], [3, 4], [4, 1]],
  },
  cancer: {
    name: 'Cancer',
    sanskrit: 'Karka',
    symbol: '\u264b\ufe0e',
    constellation: 'Cancri',
    compat: { sign: 'scorpio', score: 85 },
    stars: [
      { name: 'Al Tarf', x: 28, y: 68, role: 'anchor' },
      { name: 'Acubens', x: 70, y: 62, role: 'balance' },
      { name: 'Asellus Aus.', x: 48, y: 40, role: 'triangle' },
      { name: 'Asellus Bor.', x: 42, y: 27, role: 'orbit' },
      { name: 'Iota Cnc', x: 20, y: 18, role: 'orbit' },
    ],
    lines: [[0, 2], [2, 1], [2, 3], [3, 4]],
  },
  leo: {
    name: 'Leo',
    sanskrit: 'Simha',
    symbol: '\u264c\ufe0e',
    constellation: 'Leonis',
    compat: { sign: 'aries', score: 82 },
    stars: [
      { name: 'Regulus', x: 22, y: 62, role: 'anchor' },
      { name: 'Denebola', x: 80, y: 55, role: 'balance' },
      { name: 'Algieba', x: 36, y: 40, role: 'triangle' },
      { name: 'Zosma', x: 58, y: 47, role: 'orbit' },
      { name: 'Adhafera', x: 28, y: 24, role: 'orbit' },
    ],
    lines: [[0, 2], [2, 4], [2, 3], [3, 1]],
  },
  virgo: {
    name: 'Virgo',
    sanskrit: 'Kanya',
    symbol: '\u264d\ufe0e',
    constellation: 'Virginis',
    compat: { sign: 'taurus', score: 88 },
    stars: [
      { name: 'Spica', x: 70, y: 74, role: 'anchor' },
      { name: 'Vindemiatrix', x: 22, y: 26, role: 'balance' },
      { name: 'Porrima', x: 46, y: 50, role: 'triangle' },
      { name: 'Heze', x: 60, y: 59, role: 'orbit' },
      { name: 'Zaniah', x: 34, y: 61, role: 'orbit' },
    ],
    lines: [[0, 3], [3, 2], [2, 1], [2, 4]],
  },
  libra: {
    name: 'Libra',
    sanskrit: 'Tula',
    symbol: '\u264e\ufe0e',
    constellation: 'Librae',
    compat: { sign: 'gemini', score: 79 },
    stars: [
      { name: 'Zubeneschamali', x: 44, y: 21, role: 'anchor' },
      { name: 'Brachium', x: 19, y: 70, role: 'balance' },
      { name: 'Zubenelgenubi', x: 34, y: 53, role: 'triangle' },
      { name: 'Gamma Lib', x: 60, y: 38, role: 'orbit' },
      { name: 'Upsilon Lib', x: 67, y: 59, role: 'orbit' },
    ],
    lines: [[0, 2], [2, 1], [0, 3], [3, 4]],
  },
  scorpio: {
    name: 'Scorpio',
    sanskrit: 'Vrishchika',
    symbol: '\u264f\ufe0e',
    constellation: 'Scorpii',
    compat: { sign: 'cancer', score: 85 },
    stars: [
      { name: 'Antares', x: 34, y: 30, role: 'anchor' },
      { name: 'Shaula', x: 78, y: 75, role: 'balance' },
      { name: 'Graffias', x: 20, y: 18, role: 'triangle' },
      { name: 'Dschubba', x: 28, y: 23, role: 'orbit' },
      { name: 'Lesath', x: 84, y: 66, role: 'orbit' },
    ],
    lines: [[0, 2], [2, 3], [0, 1], [1, 4]],
  },
  sagittarius: {
    name: 'Sagittarius',
    sanskrit: 'Dhanu',
    symbol: '\u2650\ufe0e',
    constellation: 'Sagittarii',
    compat: { sign: 'aries', score: 76 },
    stars: [
      { name: 'Kaus Australis', x: 56, y: 74, role: 'anchor' },
      { name: 'Nunki', x: 72, y: 34, role: 'balance' },
      { name: 'Kaus Borealis', x: 36, y: 44, role: 'triangle' },
      { name: 'Kaus Media', x: 46, y: 58, role: 'orbit' },
      { name: 'Ascella', x: 64, y: 56, role: 'orbit' },
    ],
    lines: [[0, 3], [3, 2], [4, 1], [0, 4]],
  },
  capricorn: {
    name: 'Capricorn',
    sanskrit: 'Makara',
    symbol: '\u2651\ufe0e',
    constellation: 'Capricorni',
    compat: { sign: 'taurus', score: 83 },
    stars: [
      { name: 'Deneb Algedi', x: 74, y: 37, role: 'anchor' },
      { name: 'Algedi', x: 14, y: 27, role: 'balance' },
      { name: 'Nashira', x: 62, y: 31, role: 'triangle' },
      { name: 'Dabih', x: 22, y: 33, role: 'orbit' },
      { name: 'Zeta Cap', x: 50, y: 56, role: 'orbit' },
    ],
    lines: [[0, 2], [2, 3], [3, 1], [2, 4]],
  },
  aquarius: {
    name: 'Aquarius',
    sanskrit: 'Kumbha',
    symbol: '\u2652\ufe0e',
    constellation: 'Aquarii',
    compat: { sign: 'gemini', score: 80 },
    stars: [
      { name: 'Sadalsuud', x: 30, y: 27, role: 'anchor' },
      { name: 'Albali', x: 62, y: 64, role: 'balance' },
      { name: 'Sadalmelik', x: 58, y: 31, role: 'triangle' },
      { name: 'Sadachbia', x: 46, y: 48, role: 'orbit' },
      { name: 'Ancha', x: 50, y: 57, role: 'orbit' },
    ],
    lines: [[0, 2], [2, 3], [3, 4], [4, 1]],
  },
  pisces: {
    name: 'Pisces',
    sanskrit: 'Meena',
    symbol: '\u2653\ufe0e',
    constellation: 'Piscium',
    compat: { sign: 'scorpio', score: 77 },
    stars: [
      { name: 'Eta Piscium', x: 38, y: 25, role: 'anchor' },
      { name: 'Alrescha', x: 64, y: 50, role: 'balance' },
      { name: 'Gamma Psc', x: 74, y: 31, role: 'triangle' },
      { name: 'Omega Psc', x: 20, y: 40, role: 'orbit' },
      { name: 'Iota Psc', x: 32, y: 65, role: 'orbit' },
    ],
    lines: [[0, 2], [0, 3], [0, 1], [1, 4]],
  },
}

function dateToIso(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function isoToDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function formatDob(date: Date) {
  return `${date.getDate()} ${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}`
}

function getZodiacKey(date: Date): SignKey {
  const month = date.getMonth() + 1
  const day = date.getDate()

  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return 'aries'
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return 'taurus'
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return 'gemini'
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return 'cancer'
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return 'leo'
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return 'virgo'
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return 'libra'
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return 'scorpio'
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return 'sagittarius'
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return 'capricorn'
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return 'aquarius'
  return 'pisces'
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

export default function OnboardingPhotos() {
  const router = useRouter()
  const supabase = createClient()

  const [name, setName] = useState('')
  const [dob, setDob] = useState<Date | null>(null)
  const [photos, setPhotos] = useState<Array<string | null>>([null, null, null, null, null])
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [toast, setToast] = useState('')
  const [feedback, setFeedback] = useState('Add your first photo.')
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [calendarMode, setCalendarMode] = useState<'days' | 'months' | 'years'>('days')
  const [viewYear, setViewYear] = useState(2003)
  const [viewMonth, setViewMonth] = useState(5)
  const [pendingSlot, setPendingSlot] = useState<number | null>(null)
  const [userId, setUserId] = useState<string | null>(null)

  const boxRef = useRef<HTMLDivElement>(null)
  const lineCanvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const filledCount = photos.filter(Boolean).length
  const nextSlot = photos.findIndex((p) => !p)
  const nextSlotIndex = nextSlot === -1 ? null : nextSlot
  const zodiacKey = dob ? getZodiacKey(dob) : null
  const zodiac = zodiacKey ? SIGNS[zodiacKey] : null
  const isReady = Boolean(dob && name.trim().length >= 2 && filledCount >= 2)

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.auth.getUser()
      const user = data.user
      if (!user) {
        router.replace('/login')
        return
      }

      setUserId(user.id)

      const [profileRes, dobRes] = await Promise.all([
        supabase.from('profiles').select('name, photos').eq('id', user.id).maybeSingle(),
        supabase.from('profile_birthdates').select('dob').eq('user_id', user.id).maybeSingle(),
      ])

      if (profileRes.data?.name) setName(profileRes.data.name)
      if (profileRes.data?.photos?.length) {
        const next = [null, null, null, null, null] as Array<string | null>
        profileRes.data.photos.slice(0, 5).forEach((url, index) => {
          next[index] = url
        })
        setPhotos(next)
      }

      if (dobRes.data?.dob) {
        const parsed = isoToDate(dobRes.data.dob)
        setDob(parsed)
        setViewYear(parsed.getFullYear())
        setViewMonth(parsed.getMonth())
      }
    }

    load()
  }, [router, supabase])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!zodiac) {
      setFeedback('Add your first photo.')
      return
    }
    if (filledCount === 0) setFeedback('Add your first photo.')
    else if (filledCount === 1) setFeedback('Anchor star placed.')
    else if (filledCount === 2) setFeedback('Balance added.')
    else if (filledCount === 3) setFeedback('Structure locked.')
    else if (filledCount === 4) setFeedback('Layer added.')
    else setFeedback('Outer orbit formed.')
  }, [zodiac, filledCount])

  useEffect(() => {
    if (!zodiac || !boxRef.current || !lineCanvasRef.current) return
    const canvas = lineCanvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const draw = () => {
      const rect = boxRef.current?.getBoundingClientRect()
      if (!rect) return
      canvas.width = rect.width
      canvas.height = rect.height
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      zodiac.lines.forEach(([a, b]) => {
        const s1 = zodiac.stars[a]
        const s2 = zodiac.stars[b]
        const x1 = (s1.x / 100) * canvas.width
        const y1 = (s1.y / 100) * canvas.height
        const x2 = (s2.x / 100) * canvas.width
        const y2 = (s2.y / 100) * canvas.height
        const lit = Boolean(photos[a] && photos[b])

        const gradient = ctx.createLinearGradient(x1, y1, x2, y2)
        if (lit) {
          gradient.addColorStop(0, 'rgba(212,196,172,0.15)')
          gradient.addColorStop(0.5, 'rgba(184,168,144,0.92)')
          gradient.addColorStop(1, 'rgba(158,173,160,0.2)')
        } else {
          gradient.addColorStop(0, 'rgba(184,168,144,0.03)')
          gradient.addColorStop(0.5, 'rgba(184,168,144,0.15)')
          gradient.addColorStop(1, 'rgba(184,168,144,0.03)')
        }

        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.strokeStyle = gradient
        ctx.lineWidth = lit ? 1.2 : 0.7
        ctx.stroke()
      })
    }

    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(boxRef.current)
    window.addEventListener('resize', draw)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', draw)
    }
  }, [zodiac, photos])

  const dayCells = useMemo(() => {
    const cells: Array<{
      day: number
      monthOffset: -1 | 0 | 1
      selected: boolean
      disabled: boolean
    }> = []
    const today = new Date()
    const firstDay = new Date(viewYear, viewMonth, 1).getDay()
    const daysThisMonth = getDaysInMonth(viewYear, viewMonth)
    const daysPrevMonth = getDaysInMonth(viewYear, viewMonth - 1)

    for (let i = firstDay - 1; i >= 0; i -= 1) {
      cells.push({ day: daysPrevMonth - i, monthOffset: -1, selected: false, disabled: true })
    }

    for (let day = 1; day <= daysThisMonth; day += 1) {
      const date = new Date(viewYear, viewMonth, day)
      const selected =
        Boolean(dob) &&
        dob!.getDate() === day &&
        dob!.getMonth() === viewMonth &&
        dob!.getFullYear() === viewYear
      const disabled = date > today || viewYear < MIN_YEAR || viewYear > MAX_YEAR
      cells.push({ day, monthOffset: 0, selected, disabled })
    }

    while (cells.length % 7 !== 0) {
      cells.push({ day: cells.length - (firstDay + daysThisMonth) + 1, monthOffset: 1, selected: false, disabled: true })
    }

    return cells
  }, [dob, viewMonth, viewYear])

  function showToast(message: string) {
    setToast(message)
  }

  function onPickDay(day: number) {
    const selected = new Date(viewYear, viewMonth, day)
    setDob(selected)
    setCalendarOpen(false)
    setCalendarMode('days')
    const sign = SIGNS[getZodiacKey(selected)]
    showToast(`${sign.symbol} ${sign.name} — ${sign.sanskrit}`)
  }

  function onOpenFileDialog(index: number) {
    if (!zodiac) {
      showToast('Select date of birth first.')
      return
    }
    setPendingSlot(index)
    fileInputRef.current?.click()
  }

  async function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file || pendingSlot === null || !userId) return

    setUploading(true)
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `${userId}/constellation-${Date.now()}-${pendingSlot}.${ext}`
    const { error } = await supabase.storage.from('avatars').upload(path, file)
    if (error) {
      setUploading(false)
      showToast('Upload failed. Try again.')
      return
    }

    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    setPhotos((prev) => {
      const next = [...prev]
      next[pendingSlot] = data.publicUrl
      return next
    })

    if (zodiac) {
      const role = zodiac.stars[pendingSlot].role
      if (role === 'anchor') showToast('Anchor star placed.')
      else if (role === 'balance') showToast('Balance added.')
      else if (role === 'triangle') showToast('Structure locked.')
      else showToast('Layer added.')
    }

    setPendingSlot(null)
    setUploading(false)
    event.target.value = ''
  }

  async function onContinue() {
    if (!isReady || !userId || !dob || !zodiacKey) return

    setSaving(true)
    const cleanedPhotos = photos.filter((url): url is string => Boolean(url))
    const profilePayload = {
      id: userId,
      name: name.trim(),
      photos: cleanedPhotos,
      onboarding_completed: false,
      is_visible: true,
    }
    const dobPayload = {
      user_id: userId,
      dob: dateToIso(dob),
      zodiac_sign: zodiacKey,
    }

    const [profileRes, dobRes] = await Promise.all([
      supabase.from('profiles').upsert(profilePayload, { onConflict: 'id' }),
      supabase.from('profile_birthdates').upsert(dobPayload, { onConflict: 'user_id' }),
    ])

    if (profileRes.error || dobRes.error) {
      setSaving(false)
      showToast('Could not save your identity details. Please retry.')
      return
    }

    router.push('/onboarding/details')
  }

  return (
    <div className="min-h-screen bg-[#0A0704] text-[#EAE0D0] relative overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% -5%, rgba(80,50,20,0.5) 0%, transparent 65%), radial-gradient(ellipse 42% 35% at 95% 70%, rgba(60,40,15,0.1) 0%, transparent 50%), linear-gradient(180deg, rgba(10,7,4,0.05) 0%, rgba(10,7,4,1) 100%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[390px] mx-auto px-4 pt-12 pb-8">
        <header className="flex items-center justify-between">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-[#EAE0D0]/70 border border-[#B8A890]/30 bg-[#B8A890]/10 no-underline"
          >
            <ArrowLeft size={14} /> Back
          </Link>
          <span className="font-display-premium text-xl tracking-[0.15em] lowercase text-[#EAE0D0]/60">connexa</span>
        </header>

        <div className="mt-5 flex flex-col items-center gap-2">
          <span className="text-[10px] uppercase tracking-[0.28em] text-[#5E4A30] font-semibold">Step 1 of 4 - Identity</span>
          <div className="flex items-center gap-1">
            <span className="h-[2px] w-10 rounded bg-gradient-to-r from-[#B8A890] to-[#D4C8B0]" />
            <span className="h-[2px] w-5 rounded bg-[#B8A890]/20" />
            <span className="h-[2px] w-5 rounded bg-[#B8A890]/20" />
            <span className="h-[2px] w-5 rounded bg-[#B8A890]/20" />
          </div>
        </div>

        <section className="mt-7 text-center">
          <h1 className="font-serif text-[34px] leading-[1.1] tracking-[-0.01em]">Let&apos;s map who you are.</h1>
          <p className="mt-2 text-sm text-[#EAE0D0]/65 leading-relaxed">Your photos don&apos;t sit in a grid. They form a constellation.</p>
        </section>

        <section className="mt-6 space-y-3">
          <div className="rounded-2xl border border-[#B8A890]/30 bg-[#100b06]/92 p-4">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#5E4A30] font-semibold">Date of birth</p>
            <button
              type="button"
              onClick={() => setCalendarOpen((v) => !v)}
              className="mt-2 w-full flex items-center justify-between text-left bg-transparent border-0 p-0 cursor-pointer"
            >
              <span className={`font-serif text-xl ${dob ? 'text-[#EAE0D0]' : 'text-[#EAE0D0]/35'}`}>
                {dob ? formatDob(dob) : 'Select your date of birth'}
              </span>
              <span className="text-[#B8A890]/70">{calendarOpen ? <ChevronRight size={16} className="rotate-90" /> : <ChevronRight size={16} />}</span>
            </button>
            <p className="mt-1 text-xs text-[#EAE0D0]/35">Your constellation is derived from this.</p>
          </div>

          {calendarOpen && (
            <div className="rounded-2xl border border-[#B8A890]/30 bg-[#100b06]/95 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#B8A890]/15">
                <button
                  type="button"
                  onClick={() => {
                    if (calendarMode === 'days') {
                      let nextMonth = viewMonth - 1
                      let nextYear = viewYear
                      if (nextMonth < 0) {
                        nextMonth = 11
                        nextYear -= 1
                      }
                      setViewMonth(nextMonth)
                      setViewYear(nextYear)
                    } else if (calendarMode === 'years') {
                      setViewYear((y) => Math.max(MIN_YEAR, y - 1))
                    }
                  }}
                  className="h-7 w-7 rounded-full border border-[#B8A890]/30 flex items-center justify-center text-[#B8A890] bg-[#B8A890]/8"
                >
                  <ChevronLeft size={14} />
                </button>

                <div className="flex items-center gap-2 text-sm">
                  <button type="button" onClick={() => setCalendarMode((m) => (m === 'months' ? 'days' : 'months'))} className="font-serif text-[#EAE0D0]">
                    {MONTHS[viewMonth]}
                  </button>
                  <span className="text-[#B8A890]/50">·</span>
                  <button type="button" onClick={() => setCalendarMode((m) => (m === 'years' ? 'days' : 'years'))} className="font-serif text-[#EAE0D0]">
                    {viewYear}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (calendarMode === 'days') {
                      let nextMonth = viewMonth + 1
                      let nextYear = viewYear
                      if (nextMonth > 11) {
                        nextMonth = 0
                        nextYear += 1
                      }
                      setViewMonth(nextMonth)
                      setViewYear(nextYear)
                    } else if (calendarMode === 'years') {
                      setViewYear((y) => Math.min(MAX_YEAR, y + 1))
                    }
                  }}
                  className="h-7 w-7 rounded-full border border-[#B8A890]/30 flex items-center justify-center text-[#B8A890] bg-[#B8A890]/8"
                >
                  <ChevronRight size={14} />
                </button>
              </div>

              {calendarMode === 'days' && (
                <div className="px-3 py-3">
                  <div className="grid grid-cols-7 gap-1 mb-2">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                      <span key={day} className="text-[10px] text-center text-[#B8A890]/50 uppercase tracking-wider">
                        {day}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {dayCells.map((cell, index) => (
                      <button
                        key={`${cell.monthOffset}-${cell.day}-${index}`}
                        type="button"
                        disabled={cell.monthOffset !== 0 || cell.disabled}
                        onClick={() => onPickDay(cell.day)}
                        className={`h-9 rounded-full text-sm transition ${
                          cell.monthOffset !== 0
                            ? 'text-[#EAE0D0]/20'
                            : cell.selected
                              ? 'bg-gradient-to-br from-[#B8A890] to-[#5E4A30] text-[#0A0704] font-semibold'
                              : cell.disabled
                                ? 'text-[#EAE0D0]/20'
                                : 'text-[#EAE0D0]/80 hover:bg-[#B8A890]/12'
                        }`}
                      >
                        {cell.day}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {calendarMode === 'months' && (
                <div className="grid grid-cols-3 gap-2 p-3">
                  {MONTHS.map((month, index) => (
                    <button
                      key={month}
                      type="button"
                      onClick={() => {
                        setViewMonth(index)
                        setCalendarMode('days')
                      }}
                      className={`rounded-lg py-2 text-sm ${index === viewMonth ? 'bg-[#B8A890]/18 text-[#D4C8B0] border border-[#B8A890]/40' : 'text-[#EAE0D0]/70 hover:bg-[#B8A890]/10'}`}
                    >
                      {month.slice(0, 3)}
                    </button>
                  ))}
                </div>
              )}

              {calendarMode === 'years' && (
                <div className="grid grid-cols-4 gap-2 p-3 max-h-[220px] overflow-y-auto">
                  {Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }).map((_, i) => {
                    const y = MAX_YEAR - i
                    return (
                      <button
                        key={y}
                        type="button"
                        onClick={() => {
                          setViewYear(y)
                          setCalendarMode('months')
                        }}
                        className={`rounded-lg py-2 text-sm ${y === viewYear ? 'bg-[#B8A890]/18 text-[#D4C8B0] border border-[#B8A890]/40' : 'text-[#EAE0D0]/70 hover:bg-[#B8A890]/10'}`}
                      >
                        {y}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          <div className={`rounded-2xl border bg-[#100b06]/92 p-4 transition ${zodiac ? 'border-[#B8A890]/35' : 'border-[#B8A890]/20 opacity-60'}`}>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#5E4A30] font-semibold">Derived from your date of birth</p>
            <div className="mt-2 flex items-center justify-between">
              <div>
                <p className="font-serif text-2xl">{zodiac ? zodiac.name : '—'}</p>
                <p className="text-sm text-[#D4C8B0] italic">{zodiac ? zodiac.sanskrit : ''}</p>
              </div>
              <div className="h-12 w-12 rounded-full border border-[#B8A890]/30 bg-[#B8A890]/10 flex items-center justify-center text-2xl text-[#D4C8B0]">
                {zodiac ? zodiac.symbol : '—'}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#B8A890]/30 bg-[#100b06]/92 p-4">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#5E4A30] font-semibold">Your name</p>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Shivam..."
              className="mt-2 w-full bg-transparent border-0 outline-none font-serif text-3xl text-[#EAE0D0] placeholder:text-[#EAE0D0]/20"
            />
            <p className="mt-1 text-xs text-[#EAE0D0]/35">This anchors your constellation.</p>
          </div>
        </section>

        <section className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#B8A890]/40">{zodiac ? `${zodiac.constellation} - your constellation` : 'Awaiting date of birth'}</p>
            <p className="text-sm text-[#EAE0D0]/45">
              <b className="text-[#B8A890]">{filledCount}</b>/5 lit
            </p>
          </div>

          <div ref={boxRef} className="relative w-full aspect-video rounded-2xl border border-[#B8A890]/25 bg-[radial-gradient(ellipse_at_center,rgba(18,12,6,0.98)_0%,rgba(10,7,4,1)_100%)] overflow-hidden">
            <div className={`absolute inset-0 flex items-center justify-center font-display-premium text-[148px] select-none ${filledCount >= 2 ? 'text-[#B8A890]/10' : 'text-[#B8A890]/5'}`}>
              {zodiac ? zodiac.symbol : ''}
            </div>
            <canvas ref={lineCanvasRef} className="absolute inset-0 w-full h-full" />

            {zodiac?.stars.map((star, index) => {
              const filled = Boolean(photos[index])
              const nextUp = index === nextSlotIndex
              const size = star.role === 'anchor' ? 64 : star.role === 'balance' ? 52 : 48

              return (
                <div key={star.name}>
                  <button
                    type="button"
                    onClick={() => onOpenFileDialog(index)}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform ${!filled ? 'hover:scale-110' : ''}`}
                    style={{
                      left: `${star.x}%`,
                      top: `${star.y}%`,
                      width: size,
                      height: size,
                    }}
                  >
                    <div
                      className={`relative h-full w-full rounded-full overflow-hidden border ${
                        filled
                          ? star.role === 'anchor'
                            ? 'border-[#C87A4A] shadow-[0_0_0_2px_rgba(200,122,74,0.22),0_0_20px_rgba(200,122,74,0.25)]'
                            : 'border-[#B8A890] shadow-[0_0_0_2px_rgba(184,168,144,0.2),0_0_16px_rgba(184,168,144,0.2)]'
                          : nextUp
                            ? 'border-[#B8A890]/60 shadow-[0_0_0_5px_rgba(184,168,144,0.08),0_0_16px_rgba(184,168,144,0.2)]'
                            : 'border-[#B8A890]/25'
                      } bg-[radial-gradient(circle_at_40%_35%,rgba(24,16,8,0.95)_0%,rgba(12,8,4,0.98)_100%)]`}
                    >
                      {filled && <img src={photos[index] as string} alt={`${star.name} slot`} className="h-full w-full object-cover" />}
                      {!filled && <span className={`absolute inset-0 flex items-center justify-center ${star.role === 'anchor' ? 'text-xl' : 'text-base'} text-[#B8A890]/35`}>+</span>}
                      {filled && (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            setPhotos((prev) => {
                              const next = [...prev]
                              next[index] = null
                              return next
                            })
                          }}
                          className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-[#120b06]/90 border border-[#B8A890]/40 flex items-center justify-center text-[#EAE0D0]/80"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </button>

                  <span
                    className={`absolute -translate-x-1/2 text-[10px] italic ${filled ? (index === 0 ? 'text-[#C87A4A]/85' : 'text-[#B8A890]/80') : 'text-[#B8A890]/40'}`}
                    style={{ left: `${star.x}%`, top: `calc(${star.y}% + ${size / 2 + 14}px)` }}
                  >
                    {star.name}
                  </span>
                </div>
              )
            })}
          </div>

          <div className="mt-2 flex items-center justify-between min-h-[20px]">
            <p className="text-sm text-[#B8A890]">{feedback}</p>
            <p className="text-xs italic text-[#EAE0D0]/30">{filledCount > 0 && filledCount < 3 ? 'Constellations feel clearer with 3+ photos.' : ''}</p>
          </div>
        </section>

        <section className="mt-6">
          <button
            type="button"
            onClick={onContinue}
            disabled={!isReady || saving || uploading}
            className={`w-full rounded-full py-4 text-xs uppercase tracking-[0.2em] font-semibold transition ${
              isReady && !saving && !uploading
                ? 'bg-gradient-to-r from-[#D4C8B0] via-[#B8A890] to-[#B8C8BC] text-[#0A0704] shadow-[0_8px_30px_rgba(184,168,144,0.35)]'
                : 'bg-[#B8A890]/8 border border-[#B8A890]/20 text-[#B8A890]/40'
            }`}
          >
            {saving ? 'Saving...' : 'Continue ->'}
          </button>

          <div className={`mt-3 text-center transition-opacity ${isReady ? 'opacity-100' : 'opacity-0'}`}>
            <p className="text-sm text-[#D4C8B0]">Your constellation is visible.</p>
            <span className="text-xs text-[#EAE0D0]/60">You can keep refining it anytime.</span>
          </div>
        </section>
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" onChange={onFileChange} className="hidden" />

      {toast ? (
        <div className="fixed bottom-7 left-1/2 -translate-x-1/2 z-50 rounded-full border border-[#B8A890]/35 bg-[#120b06]/95 px-5 py-2.5 text-sm text-[#EAE0D0] backdrop-blur-md">
          {toast}
        </div>
      ) : null}
    </div>
  )
}
