'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { MotionPage } from '@/components/animation/MotionPage'
import { BackIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, OpenArrowIcon, CalendarIcon } from '@/components/icons'
import { useSFX } from '@/lib/sfx'
import {
  isPoolSchemaMissingError,
  markPoolOnboardingStep,
  omitPoolSchemaFields,
  parseOnboardingQueryContext,
  resolvePoolForWrite,
  type Pool,
  withOnboardingContext,
} from '@/lib/pool-onboarding'
import { useReducedMotion } from '@/lib/animation/useReducedMotion'
import styles from './onboarding-identity.module.css'

type StarRole = 'anchor' | 'balance' | 'triangle' | 'orbit'
type SignKey = 'aries' | 'taurus' | 'gemini' | 'cancer' | 'leo' | 'virgo' | 'libra' | 'scorpio' | 'sagittarius' | 'capricorn' | 'aquarius' | 'pisces'
type Star = { name: string; x: number; y: number; role: StarRole }
type SignDef = { name: string; sanskrit: string; sym: string; const: string; compat: { sign: SignKey; score: number }; stars: Star[]; lines: Array<[number, number]> }
type StarParticle = { x: number; y: number; r: number; al: number; ts: number; td: 1 | -1; dr: number; col: string }
type ShooterParticle = { x: number; y: number; vx: number; vy: number; life: number; dec: number }
type LineSeg = { x1: number; y1: number; x2: number; y2: number; lit: boolean; progress: number; off: number; idxA: number; idxB: number }

const MIN_YEAR = 1990
const MAX_YEAR = 2007
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const PH_NAMES = ['Shivam...', 'Priya...', 'Aryan...', 'Ananya...', 'Rohan...', 'Meera...']
const MAX_PHOTO_BYTES = 8 * 1024 * 1024

const SIGNS: Record<SignKey, SignDef> = {
  aries: { name: 'Aries', sanskrit: 'Mesha', sym: '♈', const: 'Arietis', compat: { sign: 'leo', score: 82 }, stars: [{ name: 'Hamal', x: 38, y: 44, role: 'anchor' }, { name: 'Botein', x: 74, y: 56, role: 'balance' }, { name: 'Sheratan', x: 54, y: 38, role: 'triangle' }, { name: 'Mesarthim', x: 63, y: 33, role: 'orbit' }, { name: 'Lilii Borea', x: 21, y: 30, role: 'orbit' }], lines: [[0, 2], [2, 1], [0, 4], [2, 3]] },
  taurus: { name: 'Taurus', sanskrit: 'Vrishabha', sym: '♉', const: 'Tauri', compat: { sign: 'virgo', score: 88 }, stars: [{ name: 'Aldebaran', x: 42, y: 54, role: 'anchor' }, { name: 'Elnath', x: 18, y: 18, role: 'balance' }, { name: 'Zeta Tauri', x: 22, y: 32, role: 'triangle' }, { name: 'Ain', x: 54, y: 44, role: 'orbit' }, { name: 'Alcyone', x: 74, y: 30, role: 'orbit' }], lines: [[0, 2], [2, 1], [0, 3], [3, 4]] },
  gemini: { name: 'Gemini', sanskrit: 'Mithuna', sym: '♊', const: 'Geminorum', compat: { sign: 'libra', score: 79 }, stars: [{ name: 'Pollux', x: 64, y: 20, role: 'anchor' }, { name: 'Propus', x: 23, y: 74, role: 'balance' }, { name: 'Castor', x: 56, y: 13, role: 'triangle' }, { name: 'Alhena', x: 67, y: 56, role: 'orbit' }, { name: 'Tejat', x: 30, y: 66, role: 'orbit' }], lines: [[0, 2], [0, 3], [3, 4], [4, 1]] },
  cancer: { name: 'Cancer', sanskrit: 'Karka', sym: '♋', const: 'Cancri', compat: { sign: 'scorpio', score: 85 }, stars: [{ name: 'Al Tarf', x: 28, y: 68, role: 'anchor' }, { name: 'Acubens', x: 70, y: 62, role: 'balance' }, { name: 'Asellus Aus.', x: 48, y: 40, role: 'triangle' }, { name: 'Asellus Bor.', x: 42, y: 27, role: 'orbit' }, { name: 'Iota Cnc', x: 20, y: 18, role: 'orbit' }], lines: [[0, 2], [2, 1], [2, 3], [3, 4]] },
  leo: { name: 'Leo', sanskrit: 'Simha', sym: '♌', const: 'Leonis', compat: { sign: 'aries', score: 82 }, stars: [{ name: 'Regulus', x: 22, y: 62, role: 'anchor' }, { name: 'Denebola', x: 80, y: 55, role: 'balance' }, { name: 'Algieba', x: 36, y: 40, role: 'triangle' }, { name: 'Zosma', x: 58, y: 47, role: 'orbit' }, { name: 'Adhafera', x: 28, y: 24, role: 'orbit' }], lines: [[0, 2], [2, 4], [2, 3], [3, 1]] },
  virgo: { name: 'Virgo', sanskrit: 'Kanya', sym: '♍', const: 'Virginis', compat: { sign: 'taurus', score: 88 }, stars: [{ name: 'Spica', x: 70, y: 74, role: 'anchor' }, { name: 'Vindemiatrix', x: 22, y: 26, role: 'balance' }, { name: 'Porrima', x: 46, y: 50, role: 'triangle' }, { name: 'Heze', x: 60, y: 59, role: 'orbit' }, { name: 'Zaniah', x: 34, y: 61, role: 'orbit' }], lines: [[0, 3], [3, 2], [2, 1], [2, 4]] },
  libra: { name: 'Libra', sanskrit: 'Tula', sym: '♎', const: 'Librae', compat: { sign: 'gemini', score: 79 }, stars: [{ name: 'Zubeneschamali', x: 44, y: 21, role: 'anchor' }, { name: 'Brachium', x: 19, y: 70, role: 'balance' }, { name: 'Zubenelgenubi', x: 34, y: 53, role: 'triangle' }, { name: 'Gamma Lib', x: 60, y: 38, role: 'orbit' }, { name: 'Upsilon Lib', x: 67, y: 59, role: 'orbit' }], lines: [[0, 2], [2, 1], [0, 3], [3, 4]] },
  scorpio: { name: 'Scorpio', sanskrit: 'Vrishchika', sym: '♏', const: 'Scorpii', compat: { sign: 'cancer', score: 85 }, stars: [{ name: 'Antares', x: 34, y: 30, role: 'anchor' }, { name: 'Shaula', x: 78, y: 75, role: 'balance' }, { name: 'Graffias', x: 20, y: 18, role: 'triangle' }, { name: 'Dschubba', x: 28, y: 23, role: 'orbit' }, { name: 'Lesath', x: 84, y: 66, role: 'orbit' }], lines: [[0, 2], [2, 3], [0, 1], [1, 4]] },
  sagittarius: { name: 'Sagittarius', sanskrit: 'Dhanu', sym: '♐', const: 'Sagittarii', compat: { sign: 'aries', score: 76 }, stars: [{ name: 'Kaus Australis', x: 56, y: 74, role: 'anchor' }, { name: 'Nunki', x: 72, y: 34, role: 'balance' }, { name: 'Kaus Borealis', x: 36, y: 44, role: 'triangle' }, { name: 'Kaus Media', x: 46, y: 58, role: 'orbit' }, { name: 'Ascella', x: 64, y: 56, role: 'orbit' }], lines: [[0, 3], [3, 2], [4, 1], [0, 4]] },
  capricorn: { name: 'Capricorn', sanskrit: 'Makara', sym: '♑', const: 'Capricorni', compat: { sign: 'taurus', score: 83 }, stars: [{ name: 'Deneb Algedi', x: 74, y: 37, role: 'anchor' }, { name: 'Algedi', x: 14, y: 27, role: 'balance' }, { name: 'Nashira', x: 62, y: 31, role: 'triangle' }, { name: 'Dabih', x: 22, y: 33, role: 'orbit' }, { name: 'Zeta Cap', x: 50, y: 56, role: 'orbit' }], lines: [[0, 2], [2, 3], [3, 1], [2, 4]] },
  aquarius: { name: 'Aquarius', sanskrit: 'Kumbha', sym: '♒', const: 'Aquarii', compat: { sign: 'gemini', score: 80 }, stars: [{ name: 'Sadalsuud', x: 30, y: 27, role: 'anchor' }, { name: 'Albali', x: 62, y: 64, role: 'balance' }, { name: 'Sadalmelik', x: 58, y: 31, role: 'triangle' }, { name: 'Sadachbia', x: 46, y: 48, role: 'orbit' }, { name: 'Ancha', x: 50, y: 57, role: 'orbit' }], lines: [[0, 2], [2, 3], [3, 4], [4, 1]] },
  pisces: { name: 'Pisces', sanskrit: 'Meena', sym: '♓', const: 'Piscium', compat: { sign: 'scorpio', score: 77 }, stars: [{ name: 'Eta Piscium', x: 38, y: 25, role: 'anchor' }, { name: 'Alrescha', x: 64, y: 50, role: 'balance' }, { name: 'Gamma Psc', x: 74, y: 31, role: 'triangle' }, { name: 'Omega Psc', x: 20, y: 40, role: 'orbit' }, { name: 'Iota Psc', x: 32, y: 65, role: 'orbit' }], lines: [[0, 2], [0, 3], [0, 1], [1, 4]] },
}

function getZodiacKey(date: Date): SignKey {
  const m = date.getMonth() + 1
  const d = date.getDate()
  if ((m === 3 && d >= 21) || (m === 4 && d <= 19)) return 'aries'
  if ((m === 4 && d >= 20) || (m === 5 && d <= 20)) return 'taurus'
  if ((m === 5 && d >= 21) || (m === 6 && d <= 20)) return 'gemini'
  if ((m === 6 && d >= 21) || (m === 7 && d <= 22)) return 'cancer'
  if ((m === 7 && d >= 23) || (m === 8 && d <= 22)) return 'leo'
  if ((m === 8 && d >= 23) || (m === 9 && d <= 22)) return 'virgo'
  if ((m === 9 && d >= 23) || (m === 10 && d <= 22)) return 'libra'
  if ((m === 10 && d >= 23) || (m === 11 && d <= 21)) return 'scorpio'
  if ((m === 11 && d >= 22) || (m === 12 && d <= 21)) return 'sagittarius'
  if ((m === 12 && d >= 22) || (m === 1 && d <= 19)) return 'capricorn'
  if ((m === 1 && d >= 20) || (m === 2 && d <= 18)) return 'aquarius'
  return 'pisces'
}

export default function OnboardingPhotos() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const sfx = useSFX()
  const reduced = useReducedMotion()

  const [userId, setUserId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [dob, setDob] = useState<Date | null>(null)
  const [photos, setPhotos] = useState<Array<string | null>>([null, null, null, null, null])
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [pendingSlot, setPendingSlot] = useState<number | null>(null)
  const [calOpen, setCalOpen] = useState(false)
  const [calMode, setCalMode] = useState<'days' | 'months' | 'years'>('days')
  const [calYear, setCalYear] = useState(2003)
  const [calMonth, setCalMonth] = useState(5)
  const [toastMsg, setToastMsg] = useState('')
  const [toastType, setToastType] = useState('')
  const [feedback, setFeedback] = useState('')
  const [showFeedback, setShowFeedback] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loadNonce, setLoadNonce] = useState(0)
  const [placeholder, setPlaceholder] = useState('')
  const [nameFocused, setNameFocused] = useState(false)
  const [justLit, setJustLit] = useState<number | null>(null)
  const [isComplete, setIsComplete] = useState(false)
  const [shimmer, setShimmer] = useState(false)
  const [boxDims, setBoxDims] = useState({ w: 380, h: 213 })
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null)
  const [activePool, setActivePool] = useState<Pool>('A')

  const fileInputRef = useRef<HTMLInputElement>(null)
  const starCanvasRef = useRef<HTMLCanvasElement>(null)
  const lineCanvasRef = useRef<HTMLCanvasElement>(null)
  const matchCanvasRef = useRef<HTMLCanvasElement>(null)
  const constBoxRef = useRef<HTMLDivElement>(null)
  const dobCardRef = useRef<HTMLDivElement>(null)
  const calWrapRef = useRef<HTMLDivElement>(null)
  const yearGridRef = useRef<HTMLDivElement>(null)
  const nameCardRef = useRef<HTMLDivElement>(null)
  const mousePos = useRef({ x: 0, y: 0 })
  const starsRef = useRef<StarParticle[]>([])
  const shootersRef = useRef<ShooterParticle[]>([])
  const lineSegsRef = useRef<LineSeg[]>([])
  const lineTRef = useRef(0)

  const filledCount = photos.filter(Boolean).length
  const nextSlotIndex = photos.findIndex((p) => !p)
  const zodiacKey = dob ? getZodiacKey(dob) : null
  const zodiac = zodiacKey ? SIGNS[zodiacKey] : null
  const compatZodiac = zodiac ? SIGNS[zodiac.compat.sign] : null
  const isReady = Boolean(dob && name.trim().length >= 2 && filledCount >= 2)
  const onboardingContext = useMemo(
    () =>
      parseOnboardingQueryContext({
        ctx: searchParams?.get('ctx'),
        pool: searchParams?.get('pool') || activePool,
      }),
    [activePool, searchParams],
  )

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        setLoading(true)
        setLoadError(null)
        const { data: { user } } = await supabase.auth.getUser()
        if (!mounted) return
        if (!user) {
          router.replace('/login')
          return
        }
        setUserId(user.id)

        const [profRes, dobRes] = await Promise.all([
          supabase.from('profiles').select('name, photos, primary_pool, looking_for').eq('id', user.id).maybeSingle(),
          supabase.from('profile_birthdates').select('dob').eq('user_id', user.id).maybeSingle(),
        ])
        if (!mounted) return

        if (profRes.data?.name) setName(profRes.data.name)
        if (profRes.data?.photos?.length) {
          const next: Array<string | null> = [null, null, null, null, null]
          profRes.data.photos.slice(0, 5).forEach((url: string, i: number) => { next[i] = url })
          setPhotos(next)
        }
        if (dobRes.data?.dob) {
          const d = new Date(dobRes.data.dob + 'T12:00:00')
          setDob(d)
          setCalYear(d.getFullYear())
          setCalMonth(d.getMonth())
        }

        const onboardingContext = parseOnboardingQueryContext({
          ctx: searchParams.get('ctx'),
          pool: searchParams.get('pool'),
        })
        const resolvedPool = resolvePoolForWrite({
          primary_pool: (profRes.data as { primary_pool?: string | null } | null)?.primary_pool || null,
          looking_for: (profRes.data as { looking_for?: string | null } | null)?.looking_for || null,
          explicit_pool: onboardingContext.pool,
          local_pool: typeof window !== 'undefined' ? window.localStorage.getItem('connexa_active_pool') : null,
        })
        setActivePool(resolvedPool)
      } catch (error) {
        if (mounted) {
          const message = error instanceof Error ? error.message : 'Could not load your signal.'
          setLoadError(message)
          showToast(message, 'err')
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void load()
    return () => { mounted = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadNonce])

  useEffect(() => {
    const t = setTimeout(() => {
      setFeedback('Add your first photo.')
      setShowFeedback(true)
    }, 1600)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (nameFocused) return
    let pi = 0
    let pc = 0
    let del = false
    let pt: ReturnType<typeof setTimeout> | null = null

    function typePH() {
      const t = PH_NAMES[pi]
      if (!del) {
        pc += 1
        setPlaceholder(t.slice(0, pc))
        if (pc >= t.length) {
          del = true
          pt = setTimeout(typePH, 1900)
          return
        }
      } else {
        pc -= 1
        setPlaceholder(t.slice(0, pc))
        if (pc === 0) {
          del = false
          pi = (pi + 1) % PH_NAMES.length
        }
      }
      pt = setTimeout(typePH, del ? 52 : 100)
    }

    pt = setTimeout(typePH, 1400)
    return () => { if (pt) clearTimeout(pt) }
  }, [nameFocused])

  useEffect(() => {
    if (filledCount < 3 && filledCount > 0) return
  }, [filledCount])

  function showToast(msg: string, type: 'steel' | 'warm' | 'sage' | 'err' | '' = '') {
    setToastMsg(msg)
    setToastType(type)
    setTimeout(() => setToastMsg(''), 3200)
  }

  useEffect(() => {
    if (!calOpen) return
    function handler(e: MouseEvent) {
      const target = e.target as Node
      const inDob = Boolean(dobCardRef.current?.contains(target))
      const inCal = Boolean(calWrapRef.current?.contains(target))
      if (!inDob && !inCal) setCalOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [calOpen])

  useEffect(() => {
    if (calMode !== 'years' || !yearGridRef.current) return
    const active = yearGridRef.current.querySelector<HTMLButtonElement>(`[data-year='${calYear}']`)
    if (!active) return
    setTimeout(() => active.scrollIntoView({ block: 'center' }), 50)
  }, [calMode, calYear, calOpen])

  useEffect(() => {
    if (!constBoxRef.current) return
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      setBoxDims({ w: width, h: height })
    })
    ro.observe(constBoxRef.current)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (reduced) return
    const cv = starCanvasRef.current
    if (!cv) return
    const cx = cv.getContext('2d')
    if (!cx) return
    const canvas = cv
    const ctx = cx

    function resize() {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const handleMouse = (e: MouseEvent) => { mousePos.current = { x: e.clientX, y: e.clientY } }
    window.addEventListener('mousemove', handleMouse)

    const cols = ['rgba(244,240,232,', 'rgba(232,201,106,', 'rgba(168,159,212,', 'rgba(122,184,200,']
    const wts = [0.50, 0.30, 0.13, 0.07]
    const n = Math.floor((canvas.width * canvas.height) / 3500)
    starsRef.current = Array.from({ length: n }).map(() => {
      const r = Math.random()
      let a = 0
      let ci = 0
      for (let j = 0; j < wts.length; j += 1) {
        a += wts[j]
        if (r <= a) { ci = j; break }
      }
      return { x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: Math.random() * 1.1 + 0.18, al: Math.random() * 0.45 + 0.07, ts: Math.random() * 0.014 + 0.004, td: Math.random() > 0.5 ? 1 : -1, dr: (Math.random() - 0.5) * 0.09, col: cols[ci] }
    })

    let animId = 0
    let sT = 0
    function loop() {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (const s of starsRef.current) {
        s.al += s.ts * s.td
        if (s.al > 0.72 || s.al < 0.05) s.td *= -1
        s.x += s.dr
        if (s.x > canvas.width + 4) s.x = -4
        if (s.x < -4) s.x = canvas.width + 4
        const dx = s.x - mousePos.current.x
        const dy = s.y - mousePos.current.y
        const d = Math.sqrt(dx * dx + dy * dy)
        const g = d < 100 ? (1 - d / 100) * 0.38 : 0
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r + g * 1.8, 0, Math.PI * 2)
        if (g > 0.12) { ctx.shadowBlur = 5 + g * 8; ctx.shadowColor = s.col + '0.7)' } else ctx.shadowBlur = 0
        ctx.fillStyle = `${s.col}${Math.min(s.al + g, 0.95)})`
        ctx.fill()
        ctx.shadowBlur = 0
      }
      sT += 1
      if (sT > 280 + Math.random() * 160) {
        const fl = Math.random() > 0.5
        shootersRef.current.push({ x: fl ? -20 : canvas.width + 20, y: Math.random() * canvas.height * 0.45, vx: fl ? 3 + Math.random() * 4.5 : -(3 + Math.random() * 4.5), vy: 0.7 + Math.random() * 2, life: 1, dec: 0.013 + Math.random() * 0.009 })
        sT = 0
      }
      for (let i = shootersRef.current.length - 1; i >= 0; i -= 1) {
        const s = shootersRef.current[i]
        const tl = 50 + Math.random() * 35
        const spd = Math.abs(s.vx)
        const g2 = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * (tl / spd), s.y - s.vy * (tl / spd))
        g2.addColorStop(0, `rgba(232,201,106,${s.life * 0.85})`)
        g2.addColorStop(0.4, `rgba(168,159,212,${s.life * 0.25})`)
        g2.addColorStop(1, 'transparent')
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(s.x - s.vx * (tl / spd), s.y - s.vy * (tl / spd))
        ctx.strokeStyle = g2
        ctx.lineWidth = 1.2 * s.life
        ctx.stroke()
        s.x += s.vx
        s.y += s.vy
        s.life -= s.dec
        if (s.life <= 0) shootersRef.current.splice(i, 1)
      }
      animId = requestAnimationFrame(loop)
    }

    loop()
    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', handleMouse)
    }
  }, [reduced])

  useEffect(() => {
    const lc = lineCanvasRef.current
    if (!lc || !constBoxRef.current) return
    const lx = lc.getContext('2d')
    if (!lx) return
    const lineCanvas = lc
    const lineCtx = lx

    function resizeLc() {
      if (!constBoxRef.current) return
      lineCanvas.width = constBoxRef.current.offsetWidth
      lineCanvas.height = constBoxRef.current.offsetHeight
    }

    resizeLc()
    if (!zodiac) {
      lineCtx.clearRect(0, 0, lineCanvas.width, lineCanvas.height)
      return
    }

    lineSegsRef.current = []
    const bw = lineCanvas.width
    const bh = lineCanvas.height
    zodiac.lines.forEach(([a, b], i) => {
      const sa = zodiac.stars[a]
      const sb = zodiac.stars[b]
      lineSegsRef.current.push({ x1: sa.x / 100 * bw, y1: sa.y / 100 * bh, x2: sb.x / 100 * bw, y2: sb.y / 100 * bh, lit: Boolean(photos[a] && photos[b]), progress: 0, off: Math.random() * Math.PI * 2, idxA: a, idxB: b })
      setTimeout(() => { if (lineSegsRef.current[i]) lineSegsRef.current[i].progress = 0.001 }, 180 + i * 110)
    })

    let animId = 0
    function loop() {
      lineCtx.clearRect(0, 0, lineCanvas.width, lineCanvas.height)
      lineTRef.current += 0.008
      
      // Completion shimmer effect
      const shimmerPulse = shimmer ? Math.sin(Date.now() / 150) * 0.5 + 0.5 : 0
      // Name anchor glow
      const nameGlow = nameFocused ? Math.sin(Date.now() / 300) * 0.3 + 0.3 : 0

      lineSegsRef.current.forEach((seg) => {
        seg.lit = Boolean(photos[seg.idxA] && photos[seg.idxB])
        const singleLit = Boolean(photos[seg.idxA] || photos[seg.idxB])
        
        if (seg.progress < 1) seg.progress = Math.min(seg.progress + 0.015, 1)
        if (seg.progress <= 0) return
        const p = seg.progress
        const dx = seg.x2 - seg.x1
        const dy = seg.y2 - seg.y1
        const ex = seg.x1 + dx * p
        const ey = seg.y1 + dy * p

        if (seg.lit || shimmer) {
          const t = lineTRef.current + seg.off
          const phase = Math.sin(t) * 0.5 + 0.5
          const phase2 = Math.sin(t * 1.4 + 1) * 0.5 + 0.5
          const r1 = Math.round(220 + phase * 12)
          const g1 = Math.round(185 + phase * 16)
          const b1 = Math.round(90 + phase * 20)
          const r2 = Math.round(160 + phase2 * 20)
          const g2 = Math.round(150 + phase2 * 18)
          const b2 = Math.round(210 + phase2 * 14)
          const grad = lineCtx.createLinearGradient(seg.x1, seg.y1, ex, ey)
          
          const alpha = (seg.lit ? 0.78 : 0.1) + (shimmerPulse * 0.4) + (nameGlow * 0.4)
          
          grad.addColorStop(0, `rgba(${r1},${g1},${b1},0.04)`)
          grad.addColorStop(0.18, `rgba(${r1},${g1},${b1},${alpha})`)
          grad.addColorStop(0.5, `rgba(${r2},${g2},${b2},${alpha + 0.1})`)
          grad.addColorStop(0.82, `rgba(${r1},${g1},${b1},${alpha})`)
          grad.addColorStop(1, `rgba(${r1},${g1},${b1},0.04)`)
          
          lineCtx.beginPath(); lineCtx.moveTo(seg.x1, seg.y1); lineCtx.lineTo(ex, ey)
          lineCtx.strokeStyle = `rgba(${r1},${g1},${b1},${0.1 + nameGlow * 0.2})`
          lineCtx.lineWidth = 5 + (shimmerPulse * 10)
          lineCtx.stroke()
          
          lineCtx.beginPath(); lineCtx.moveTo(seg.x1, seg.y1); lineCtx.lineTo(ex, ey)
          lineCtx.strokeStyle = grad
          lineCtx.lineWidth = 1.2 + (shimmerPulse * 2)
          lineCtx.shadowBlur = 5 + (shimmerPulse * 15) + (nameGlow * 10)
          lineCtx.shadowColor = `rgba(${r1},${g1},${b1},0.5)`
          lineCtx.stroke()
          lineCtx.shadowBlur = 0
        } else if (singleLit) {
          // Half-lit line if only one star is present
          const grad = lineCtx.createLinearGradient(seg.x1, seg.y1, ex, ey)
          grad.addColorStop(0, 'rgba(232,201,106,0.05)')
          grad.addColorStop(0.5, 'rgba(232,201,106,0.15)')
          grad.addColorStop(1, 'rgba(232,201,106,0.05)')
          lineCtx.beginPath(); lineCtx.moveTo(seg.x1, seg.y1); lineCtx.lineTo(ex, ey)
          lineCtx.strokeStyle = grad
          lineCtx.lineWidth = 0.8
          lineCtx.stroke()
        } else {
          const grad = lineCtx.createLinearGradient(seg.x1, seg.y1, ex, ey)
          grad.addColorStop(0, 'rgba(232,201,106,0.02)')
          grad.addColorStop(0.5, 'rgba(232,201,106,0.08)')
          grad.addColorStop(1, 'rgba(232,201,106,0.02)')
          lineCtx.beginPath(); lineCtx.moveTo(seg.x1, seg.y1); lineCtx.lineTo(ex, ey)
          lineCtx.strokeStyle = grad
          lineCtx.lineWidth = 0.7
          lineCtx.stroke()
        }
      })
      animId = requestAnimationFrame(loop)
    }

    loop()
    return () => cancelAnimationFrame(animId)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zodiac, photos])

  useEffect(() => {
    if (!zodiac || !compatZodiac || !matchCanvasRef.current) return
    const mc = matchCanvasRef.current
    const mctx = mc.getContext('2d')
    if (!mctx) return
    const matchCanvas = mc
    const matchCtx = mctx
    matchCanvas.width = matchCanvas.parentElement?.offsetWidth || 300
    matchCanvas.height = 82
    const w = matchCanvas.width
    const h = matchCanvas.height
    matchCtx.clearRect(0, 0, w, h)

    function drawC(d: SignDef, ox: number, oy: number, sx: number, sy: number, ca: string, cb: string, alpha: number) {
      d.lines.forEach(([a, b]) => {
        const s1 = d.stars[a]
        const s2 = d.stars[b]
        const x1 = s1.x / 100 * w * sx + ox
        const y1 = s1.y / 100 * h * sy + oy
        const x2 = s2.x / 100 * w * sx + ox
        const y2 = s2.y / 100 * h * sy + oy
        const g = matchCtx.createLinearGradient(x1, y1, x2, y2)
        g.addColorStop(0, ca.replace('~', String(alpha * 0.4)))
        g.addColorStop(0.5, cb.replace('~', String(alpha)))
        g.addColorStop(1, ca.replace('~', String(alpha * 0.4)))
        matchCtx.beginPath(); matchCtx.moveTo(x1, y1); matchCtx.lineTo(x2, y2)
        matchCtx.strokeStyle = g
        matchCtx.lineWidth = 1.1
        matchCtx.shadowBlur = 3
        matchCtx.shadowColor = cb.replace('~', '0.5')
        matchCtx.stroke()
        matchCtx.shadowBlur = 0
      })

      d.stars.forEach((s) => {
        const cx2 = s.x / 100 * w * sx + ox
        const cy2 = s.y / 100 * h * sy + oy
        const rr = s.role === 'anchor' ? 4 : 2
        const sg = matchCtx.createRadialGradient(cx2, cy2, 0, cx2, cy2, rr + 2)
        sg.addColorStop(0, cb.replace('~', String(alpha)))
        sg.addColorStop(1, 'transparent')
        matchCtx.beginPath(); matchCtx.arc(cx2, cy2, rr, 0, Math.PI * 2)
        matchCtx.fillStyle = sg
        matchCtx.fill()
      })
    }

    drawC(zodiac, w * 0.03, h * 0.06, 0.52, 0.88, 'rgba(232,201,106,~)', 'rgba(248,220,130,~)', 0.8)
    drawC(compatZodiac, w * 0.42, h * 0.06, 0.52, 0.88, 'rgba(168,159,212,~)', 'rgba(196,188,236,~)', 0.7)
    matchCtx.font = '8px DM Mono'
    matchCtx.fillStyle = 'rgba(232,201,106,0.45)'
    matchCtx.fillText(`${zodiac.sym}\uFE0E ${zodiac.name}`, 5, h - 6)
    matchCtx.fillStyle = 'rgba(168,159,212,0.45)'
    matchCtx.fillText(`${compatZodiac.sym}\uFE0E ${compatZodiac.name}`, w * 0.45, h - 6)
  }, [zodiac, compatZodiac])

  const dayCells = useMemo(() => {
    const cells: { d: number; mo: number }[] = []
    const fd = new Date(calYear, calMonth, 1).getDay()
    const dInM = new Date(calYear, calMonth + 1, 0).getDate()
    const dInP = new Date(calYear, calMonth, 0).getDate()
    for (let i = fd - 1; i >= 0; i -= 1) cells.push({ d: dInP - i, mo: -1 })
    for (let d = 1; d <= dInM; d += 1) cells.push({ d, mo: 0 })
    const rem = (7 - cells.length % 7) % 7
    for (let d = 1; d <= rem; d += 1) cells.push({ d, mo: 1 })
    return cells
  }, [calYear, calMonth])

  function resetConstellation() {
    setPhotos([null, null, null, null, null])
    setFeedback('Add your first photo.')
    setShowFeedback(true)
  }

  function selectDay(d: number) {
    const selected = new Date(calYear, calMonth, d)
    const key = getZodiacKey(selected)
    if (zodiacKey && key !== zodiacKey) resetConstellation()
    setDob(selected)
    setCalOpen(false)
    setCalMode('days')
    const sign = SIGNS[key]
    showToast(`${sign.sym}\uFE0E ${sign.name} — ${sign.sanskrit}`, 'warm')
  }

  function clearSelection() {
    setDob(null)
    resetConstellation()
    setCalOpen(false)
    setCalMode('days')
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || pendingSlot === null || !userId || !zodiac) return

    if (!file.type.startsWith('image/')) { showToast('Please choose an image file.', 'err'); e.target.value = ''; return }
    if (file.size > MAX_PHOTO_BYTES) { showToast('Photo must be under 8MB.', 'err'); e.target.value = ''; return }

    setUploading(true)
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `${userId}/constellation-${Date.now()}-${pendingSlot}.${ext}`

    const { error } = await supabase.storage.from('avatars').upload(path, file, { cacheControl: '3600', upsert: false })
    if (error) {
      setUploading(false)
      e.target.value = ''
      showToast('Upload failed. Try again.', 'err')
      return
    }

    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    setPhotos((prev) => {
      const n = [...prev]
      n[pendingSlot] = data.publicUrl
      return n
    })
    sfx.onboardingPhotoUploadSuccess()

    setJustLit(pendingSlot)
    setTimeout(() => setJustLit(null), 800)

    const role = zodiac.stars[pendingSlot].role
    const roleMsgs: Record<StarRole, string> = { anchor: 'Anchor star placed.', balance: 'Balance added.', triangle: 'Structure locked.', orbit: 'Layer added.' }
    const slotFeedback: Record<number, string> = { 0: 'Anchor star placed.', 1: 'Balance added.', 2: 'Structure locked.', 3: 'Layer added.', 4: 'Outer orbit formed.' }
    
    const newFilledCount = [...photos.slice(0, pendingSlot), data.publicUrl, ...photos.slice(pendingSlot + 1)].filter(Boolean).length
    if (newFilledCount === 5) {
      setIsComplete(true)
      setShimmer(true)
      setTimeout(() => setShimmer(false), 2000)
      setFeedback('Your constellation is complete.')
    } else {
      setFeedback(slotFeedback[pendingSlot] ?? 'Layer added.')
    }
    
    setShowFeedback(true)
    setTimeout(() => setShowFeedback(false), 3500)
    showToast(roleMsgs[role], 'steel')

    setPendingSlot(null)
    setUploading(false)
    e.target.value = ''
  }

  function handleRemovePhoto(slot: number) {
    setPhotos((prev) => {
      if (!prev[slot]) return prev
      const next = [...prev]
      next[slot] = null
      return next
    })
    sfx.onboardingPhotoRemove()
    setFeedback('Star removed from this slot.')
    setShowFeedback(true)
    setTimeout(() => setShowFeedback(false), 2200)
  }

  function handleDragStart(slot: number) {
    if (!photos[slot]) return
    setDragFromIdx(slot)
    sfx.onboardingPhotoDragMotion()
  }

  function handleDrop(slot: number) {
    if (dragFromIdx === null || dragFromIdx === slot) {
      setDragFromIdx(null)
      return
    }

    setPhotos((prev) => {
      if (!prev[dragFromIdx]) return prev
      const next = [...prev]
      const temp = next[slot]
      next[slot] = next[dragFromIdx]
      next[dragFromIdx] = temp
      return next
    })

    setDragFromIdx(null)
    sfx.onboardingPhotoDragMotion()
    setFeedback('Constellation order updated.')
    setShowFeedback(true)
    setTimeout(() => setShowFeedback(false), 2200)
  }

  async function handleContinue() {
    if (!isReady || saving || uploading || !userId || !zodiacKey || !dob) {
      if (!dob) return showToast('Enter your date of birth first.', 'err')
      if (name.trim().length < 2) return showToast('Enter your name first.', 'err')
      if (filledCount < 2) return showToast('Add at least 2 photos to continue.', 'err')
      return
    }

    setSaving(true)
    const cleaned = photos.filter(Boolean) as string[]

    try {
      const { data: currentProfile, error: currentProfileError } = await supabase
        .from('profiles')
        .select('primary_pool, looking_for, pool_onboarding')
        .eq('id', userId)
        .maybeSingle()

      const onboardingContext = parseOnboardingQueryContext({
        ctx: searchParams.get('ctx'),
        pool: searchParams.get('pool'),
      })
      const primaryPool = resolvePoolForWrite({
        primary_pool: (currentProfile as { primary_pool?: string | null } | null)?.primary_pool || null,
        looking_for: (currentProfile as { looking_for?: string | null } | null)?.looking_for || null,
        explicit_pool: onboardingContext.pool,
        local_pool: typeof window !== 'undefined' ? window.localStorage.getItem('connexa_active_pool') : null,
        fallback_pool: activePool,
      })

      const nextPoolOnboarding = markPoolOnboardingStep(
        (currentProfile as { pool_onboarding?: unknown } | null)?.pool_onboarding || null,
        'common.photos',
      )

      const nextLookingFor =
        (currentProfile as { looking_for?: string | null } | null)?.looking_for ||
        (primaryPool === 'A' ? 'dating' : 'study_partner')

      const profilePayload: Record<string, unknown> = {
        id: userId,
        name: name.trim(),
        photos: cleaned,
        pool_onboarding: nextPoolOnboarding,
        onboarding_completed: false,
        is_visible: true,
      }
      if (!onboardingContext.isSecondary) {
        profilePayload.primary_pool = primaryPool
        profilePayload.looking_for = nextLookingFor
      }
      const safeProfilePayload = isPoolSchemaMissingError(currentProfileError)
        ? omitPoolSchemaFields(profilePayload)
        : profilePayload

      let pRes = await supabase.from('profiles').upsert(
        safeProfilePayload,
        { onConflict: 'id' },
      )
      if (pRes.error && isPoolSchemaMissingError(pRes.error)) {
        pRes = await supabase.from('profiles').upsert(
          omitPoolSchemaFields(profilePayload),
          { onConflict: 'id' },
        )
      }
      const dRes = await supabase
        .from('profile_birthdates')
        .upsert({ user_id: userId, dob: dob.toISOString().split('T')[0], zodiac_sign: zodiacKey }, { onConflict: 'user_id' })

      if (pRes.error || dRes.error) {
        throw new Error(pRes.error?.message || dRes.error?.message || 'Save failed')
      }

      const target = withOnboardingContext('/onboarding/campus', onboardingContext)
      router.replace(target)
      window.setTimeout(() => {
        if (window.location.pathname.startsWith('/onboarding/photos')) {
          window.location.assign(target)
        }
      }, 800)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save details. Please retry.'
      console.error('onboarding/photos continue failed', error)
      showToast(message, 'err')
    } finally {
      setSaving(false)
    }
  }

  function handleNameCardClick(e: React.MouseEvent<HTMLDivElement>) {
    const el = nameCardRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const ripple = document.createElement('div')
    ripple.className = 'rpl'
    ripple.style.left = `${e.clientX - r.left}px`
    ripple.style.top = `${e.clientY - r.top}px`
    ripple.style.width = '200px'
    ripple.style.height = '200px'
    el.appendChild(ripple)
    requestAnimationFrame(() => {
      ripple.style.transition = 'transform 1.1s cubic-bezier(.2,.8,.3,1),opacity 1.1s ease'
      ripple.style.transform = 'translate(-50%,-50%) scale(3.5)'
      ripple.style.opacity = '0'
    })
    setTimeout(() => ripple.remove(), 1200)
  }

  const toastClass = toastType ? `toast ${toastType}` : 'toast'

  const isPoolB = activePool === 'B'
  const stepLabel = isPoolB ? 'Step 1 of 5 — Study Identity' : 'Step 1 of 5 — Identity'

  if (loading) {
    return (
      <MotionPage as="div" className={`onb-identity onb-identity--pool-${activePool} ${styles.scope} ${reduced ? 'reduced-motion' : ''}`} variant="slide-up">
        <div style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', color: 'rgba(244, 240, 232, 0.9)' }}>
          Loading your identity setup...
        </div>
      </MotionPage>
    )
  }

  if (loadError) {
    return (
      <MotionPage as="div" className={`onb-identity onb-identity--pool-${activePool} ${styles.scope} ${reduced ? 'reduced-motion' : ''}`} variant="slide-up">
        <div style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: 24 }}>
          <div style={{ maxWidth: 420, width: '100%', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 20, padding: 20, background: 'rgba(17, 10, 20, 0.65)' }}>
            <p style={{ margin: 0, color: '#ffe6e6', fontWeight: 700 }}>Could not load your identity setup</p>
            <p style={{ margin: '8px 0 16px', color: '#ffd2d2', fontSize: 13 }}>{loadError}</p>
            <button type="button" className="cta-btn ready" onClick={() => setLoadNonce((v) => v + 1)}>
              Retry
            </button>
          </div>
        </div>
      </MotionPage>
    )
  }

  return (
    <MotionPage as="div" className={`onb-identity onb-identity--pool-${activePool} ${styles.scope} ${reduced ? 'reduced-motion' : ''}`} variant="slide-up">
      <canvas id="starCanvas" ref={starCanvasRef} />
      <div className="bg" />
      <div className="grain" />

      <div id="app">
        <div className="phone">
          <div className="topbar motion-enter-1">
            <button
              className="back-btn"
              onClick={() => router.push(withOnboardingContext('/onboarding/details', onboardingContext))}
            >
              <BackIcon size={12} /> Back
            </button>
            <span className="logo">connexa</span>
          </div>

          <div className="stepbar motion-enter-1">
            <span className="step-lbl">{stepLabel}</span>
            <div className="step-dots">
              <div className="sdot active" />
              <div className="sdot" />
              <div className="sdot" />
              <div className="sdot" />
              <div className="sdot" />
            </div>
          </div>

          <div className="headline-block">
            {isPoolB ? (
              <>
                <h1 className="motion-enter-2">Let&apos;s map your<br /><em>study signal.</em></h1>
                <p className="motion-enter-3">Your photos form a focused study signal.<br />Built for calm, clear collaboration.</p>
              </>
            ) : (
              <>
                <h1 className="motion-enter-2">Let&apos;s map<br /><em>who you are.</em></h1>
                <p className="motion-enter-3">Your photos don&apos;t sit in a grid.<br />They form a constellation.</p>
              </>
            )}
          </div>

          <div className={`dob-card motion-enter-4 ${calOpen ? 'focused open' : ''}`} ref={dobCardRef}>
            <div className="card-lbl" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><CalendarIcon size={14} /> Date of birth</div>
            <div className="dob-display" onClick={() => { setCalOpen((o) => !o); if (!calOpen) setCalMode('days') }}>
              <span className={`dob-value ${dob ? 'has-val' : ''}`}>{dob ? `${dob.getDate()} ${MONTHS_SHORT[dob.getMonth()]} ${dob.getFullYear()}` : 'Select your date of birth'}</span>
              <span className="dob-chevron">
                <ChevronDownIcon size={14} />
              </span>
            </div>
            <div className="card-hint">Your constellation is derived from this.</div>
          </div>

          <div className={`cal-wrap ${calOpen ? 'open' : ''}`} ref={calWrapRef}>
            <div className="cal-card">
              <div className="cal-header">
                <button className="cal-nav" onClick={() => {
                  if (calMode === 'days') {
                    let m = calMonth - 1
                    let y = calYear
                    if (m < 0) { m = 11; y -= 1 }
                    setCalMonth(m)
                    setCalYear(y)
                  } else if (calMode === 'years') {
                    setCalYear((y) => Math.max(MIN_YEAR, y - 1))
                  }
                }}>
                  <ChevronLeftIcon size={12} />
                </button>

                <div className="cal-header-center">
                  <button className="cal-month-btn" onClick={() => setCalMode((m) => m === 'months' ? 'days' : 'months')}>{MONTHS[calMonth]}</button>
                  <span className="cal-sep">·</span>
                  <button className="cal-year-btn" onClick={() => setCalMode((m) => m === 'years' ? 'days' : 'years')}>{calYear}</button>
                </div>

                <button className="cal-nav" onClick={() => {
                  if (calMode === 'days') {
                    let m = calMonth + 1
                    let y = calYear
                    if (m > 11) { m = 0; y += 1 }
                    setCalMonth(m)
                    setCalYear(y)
                  } else if (calMode === 'years') {
                    setCalYear((y) => Math.min(MAX_YEAR, y + 1))
                  }
                }}>
                  <ChevronRightIcon size={12} />
                </button>
              </div>

              {calMode === 'years' && (
                <div className="year-grid" ref={yearGridRef}>
                  {Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }).map((_, i) => {
                    const y = MAX_YEAR - i
                    return (
                      <button key={y} data-year={y} className={`cal-year-item ${y === calYear ? 'active' : ''}`} onClick={() => { setCalYear(y); setCalMode('months') }}>{y}</button>
                    )
                  })}
                </div>
              )}

              {calMode === 'months' && (
                <div className="month-grid">
                  {MONTHS.map((m, i) => (
                    <button key={m} className={`cal-month-item ${i === calMonth ? 'active' : ''}`} onClick={() => { setCalMonth(i); setCalMode('days') }}>{m}</button>
                  ))}
                </div>
              )}

              {calMode === 'days' && (
                <div className="day-grid-wrap">
                  <div className="cal-weekdays">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <span key={d}>{d}</span>)}
                  </div>
                  <div className="cal-days">
                    {dayCells.map((c, i) => {
                      const today = new Date()
                      const isToday = c.mo === 0 && c.d === today.getDate() && calMonth === today.getMonth() && calYear === today.getFullYear()
                      const isSel = dob && c.mo === 0 && c.d === dob.getDate() && calMonth === dob.getMonth() && calYear === dob.getFullYear()
                      const disabled = c.mo !== 0 || new Date(calYear, calMonth, c.d) > today || calYear < MIN_YEAR || calYear > MAX_YEAR
                      return (
                        <button key={`${i}-${c.d}-${c.mo}`} className={`cal-day ${c.mo !== 0 ? 'other-month' : ''} ${disabled ? 'disabled' : ''} ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}`} disabled={disabled} onClick={() => selectDay(c.d)}>{c.d}</button>
                      )
                    })}
                  </div>
                </div>
              )}

              <div className="cal-footer">
                <button className="cal-clear" onClick={clearSelection}>Clear selection</button>
              </div>
            </div>
          </div>

          <div className={`sign-reveal motion-enter-4 ${zodiac ? 'visible' : ''}`}>
            <div className="sign-left">
              <span className="sign-meta">Derived from your date of birth</span>
              <div className="sign-name-row">
                <span className="sign-latin">{zodiac?.name ?? '—'}</span>
                <span className="sign-sanskrit">{zodiac?.sanskrit ?? ''}</span>
              </div>
            </div>
            <div className="sign-sym">{`${zodiac?.sym ?? '—'}\uFE0E`}</div>
          </div>

          <div className={`name-card motion-enter-4 ${nameFocused ? 'focused' : ''}`} ref={nameCardRef} onClick={handleNameCardClick}>
            <div className="card-lbl">Your name</div>
            <input
              className="name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onFocus={() => setNameFocused(true)}
              onBlur={() => setNameFocused(false)}
              placeholder={placeholder}
              autoComplete="off"
              spellCheck={false}
              maxLength={26}
            />
            <div className="card-hint">This anchors your constellation.</div>
          </div>

          <div className="const-stage motion-enter-4">
            <div className="const-header">
              <span className="const-meta">{zodiac ? `${zodiac.const} — your constellation` : 'Awaiting date of birth'}</span>
              <span className="const-counter"><b>{filledCount}</b>/5 lit</span>
            </div>

            <div className="const-box" ref={constBoxRef}>
              <div className={`glyph-wm ${filledCount >= 2 ? 'lit' : ''}`}>{zodiac ? `${zodiac.sym}\uFE0E` : ''}</div>
              <canvas ref={lineCanvasRef} id="lineCanvas" />

              {zodiac?.stars.map((s, i) => {
                const sz = s.role === 'anchor' ? 64 : s.role === 'balance' ? 52 : 48
                const isFilled = Boolean(photos[i])
                const isNext = i === nextSlotIndex
                const left = (s.x / 100) * boxDims.w
                const top = (s.y / 100) * boxDims.h
                const roleNames: Record<StarRole, string> = { anchor: 'Anchor', balance: 'Balance', triangle: 'Structure', orbit: 'Orbit' }

                return (
                  <div key={i}>
                    <div
                      className={`pslot ${isFilled ? 'filled' : ''} ${isNext && !isFilled ? 'next-up' : ''} ${justLit === i ? 'just-lit' : ''}`}
                      data-role={s.role}
                      style={{ left, top, width: sz, height: sz }}
                      draggable={isFilled}
                      onDragStart={() => handleDragStart(i)}
                      onDragOver={(e) => {
                        if (dragFromIdx === null) return
                        e.preventDefault()
                      }}
                      onDrop={() => handleDrop(i)}
                      onDragEnd={() => setDragFromIdx(null)}
                      onClick={() => { setPendingSlot(i); fileInputRef.current?.click() }}>
                      <div className="pslot-inner">
                        {photos[i] ? <img className="slot-photo" src={photos[i]} alt="" /> : null}
                        {photos[i] ? (
                          <button
                            type="button"
                            aria-label="Remove photo"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleRemovePhoto(i)
                            }}
                            style={{
                              position: 'absolute',
                              top: 4,
                              right: 4,
                              width: 18,
                              height: 18,
                              borderRadius: '50%',
                              border: '1px solid rgba(255,255,255,0.22)',
                              background: 'rgba(9,8,12,0.64)',
                              color: 'rgba(244,240,232,0.9)',
                              fontSize: 11,
                              lineHeight: '16px',
                              cursor: 'pointer',
                              zIndex: 6,
                            }}
                          >
                            x
                          </button>
                        ) : null}
                        <div className="slot-plus">+</div>
                        <div className="fill-flash" />
                        <div className="role-badge">{roleNames[s.role]}</div>
                      </div>
                    </div>
                    <div className={`star-label ${isFilled ? 'lit' : ''} ${isFilled && s.role === 'anchor' ? 'anchor-lit' : ''}`} style={{ left: left - 28, top: top + sz / 2 + 6 }}>{s.name}</div>
                  </div>
                )
              })}
            </div>

            <div className="feedback-strip">
              <span className={`feedback-msg ${showFeedback ? 'show' : ''}`}>{feedback}</span>
              <span className="nudge-msg">{filledCount > 0 && filledCount < 3 ? 'Constellations feel clearer with 3+ photos.' : ''}</span>
            </div>
          </div>

          <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" style={{ display: 'none' }} />

          <div className="cta-wrap motion-enter-5">
            <button className={`cta-btn ${isReady ? 'ready' : ''}`} onClick={handleContinue} disabled={saving || uploading}>
              <div className="cta-gold-bevel" />
              <span>{saving ? 'Saving...' : uploading ? 'Uploading...' : 'Continue'} <span className="arr"><OpenArrowIcon size={12} active tone={isReady ? 'dark' : 'light'} /></span></span>
            </button>
            <div className={`completion-copy ${isReady ? 'show' : ''}`}>
              <p>Your constellation is visible.</p>
              <span>You can keep refining it anytime.</span>
            </div>
          </div>

          {zodiac && isReady && (
            <div className="match-preview">
              <div className="match-hdr">
                <div className="match-dot" />
                <span className="match-hdr-txt">When you connect — what overlaps</span>
              </div>
              <div className="match-desc">Two constellations align in orbit. The shared geometry tells its own story.</div>
              <div className="match-viz">
                <canvas id="matchCanvas" ref={matchCanvasRef} />
                <div className="match-sign-row">
                  <div className="match-sign-card">
                    <div className="match-sign-head">Your constellation</div>
                    <div className="match-sign-badge">
                      <span className="match-sign-sym">{`${zodiac.sym}\uFE0E`}</span>
                      <span className="match-sign-name">{zodiac.name}</span>
                    </div>
                  </div>

                  <div className="match-sign-link">⋯</div>

                  <div className="match-sign-card">
                    <div className="match-sign-head">Astronomy-style pair</div>
                    <div className="match-sign-badge">
                      <span className="match-sign-sym">{`${compatZodiac?.sym ?? '—'}\uFE0E`}</span>
                      <span className="match-sign-name">{compatZodiac?.name ?? '—'}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="match-caution">Display cue only. Real Connexa compatibility uses your signal traits and prompt resonance, not zodiac signs.</div>
              <div className="match-compat">
                <span className="compat-lbl">Geometric affinity</span>
                <div className="compat-track"><div className="compat-bar" style={{ width: zodiac ? `${zodiac.compat.score}%` : '0%' }} /></div>
                <span className="compat-score">{zodiac?.compat.score ?? '—'}%</span>
              </div>
            </div>
          )}

          <div className="skip motion-enter-5">Complete this later</div>
        </div>
      </div>

      <div className={`${toastClass} ${toastMsg ? 'show' : ''}`}>{toastMsg}</div>
    </MotionPage>
  )
}
