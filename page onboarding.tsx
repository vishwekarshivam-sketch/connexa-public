'use client'

import { useEffect, useMemo, useRef, useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

// ═══════════════════════════════════════════
// TYPES & CONSTANTS
// ═══════════════════════════════════════════
type StarRole = 'anchor' | 'balance' | 'triangle' | 'orbit'
type SignKey = 'aries' | 'taurus' | 'gemini' | 'cancer' | 'leo' | 'virgo' | 'libra' | 'scorpio' | 'sagittarius' | 'capricorn' | 'aquarius' | 'pisces'

type Star = { name: string; x: number; y: number; role: StarRole }
type SignDef = { name: string; sanskrit: string; sym: string; const: string; compat: { sign: SignKey; score: number }; stars: Star[]; lines: Array<[number, number]> }
type StarParticle = { x: number; y: number; r: number; al: number; ts: number; td: 1 | -1; dr: number; col: string }
type ShooterParticle = { x: number; y: number; vx: number; vy: number; life: number; dec: number }

const MIN_YEAR = 1990
const MAX_YEAR = 2007
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const PH_NAMES = ['Shivam...', 'Priya...', 'Aryan...', 'Ananya...', 'Rohan...', 'Meera...']
const MAX_PHOTO_BYTES = 8 * 1024 * 1024

const SIGNS: Record<SignKey, SignDef> = {
  aries: { name: 'Aries', sanskrit: 'Mesha', sym: '♈', const: 'Arietis', compat: { sign: 'leo', score: 82 },
    stars: [{ name: 'Hamal', x: 38, y: 44, role: 'anchor' }, { name: 'Botein', x: 74, y: 56, role: 'balance' }, { name: 'Sheratan', x: 54, y: 38, role: 'triangle' }, { name: 'Mesarthim', x: 63, y: 33, role: 'orbit' }, { name: 'Lilii Borea', x: 21, y: 30, role: 'orbit' }],
    lines: [[0, 2], [2, 1], [0, 4], [2, 3]] },
  taurus: { name: 'Taurus', sanskrit: 'Vrishabha', sym: '♉', const: 'Tauri', compat: { sign: 'virgo', score: 88 },
    stars: [{ name: 'Aldebaran', x: 42, y: 54, role: 'anchor' }, { name: 'Elnath', x: 18, y: 18, role: 'balance' }, { name: 'Zeta Tauri', x: 22, y: 32, role: 'triangle' }, { name: 'Ain', x: 54, y: 44, role: 'orbit' }, { name: 'Alcyone', x: 74, y: 30, role: 'orbit' }],
    lines: [[0, 2], [2, 1], [0, 3], [3, 4]] },
  gemini: { name: 'Gemini', sanskrit: 'Mithuna', sym: '♊', const: 'Geminorum', compat: { sign: 'libra', score: 79 },
    stars: [{ name: 'Pollux', x: 64, y: 20, role: 'anchor' }, { name: 'Propus', x: 23, y: 74, role: 'balance' }, { name: 'Castor', x: 56, y: 13, role: 'triangle' }, { name: 'Alhena', x: 67, y: 56, role: 'orbit' }, { name: 'Tejat', x: 30, y: 66, role: 'orbit' }],
    lines: [[0, 2], [0, 3], [3, 4], [4, 1]] },
  cancer: { name: 'Cancer', sanskrit: 'Karka', sym: '♋', const: 'Cancri', compat: { sign: 'scorpio', score: 85 },
    stars: [{ name: 'Al Tarf', x: 28, y: 68, role: 'anchor' }, { name: 'Acubens', x: 70, y: 62, role: 'balance' }, { name: 'Asellus Aus.', x: 48, y: 40, role: 'triangle' }, { name: 'Asellus Bor.', x: 42, y: 27, role: 'orbit' }, { name: 'Iota Cnc', x: 20, y: 18, role: 'orbit' }],
    lines: [[0, 2], [2, 1], [2, 3], [3, 4]] },
  leo: { name: 'Leo', sanskrit: 'Simha', sym: '♌', const: 'Leonis', compat: { sign: 'aries', score: 82 },
    stars: [{ name: 'Regulus', x: 22, y: 62, role: 'anchor' }, { name: 'Denebola', x: 80, y: 55, role: 'balance' }, { name: 'Algieba', x: 36, y: 40, role: 'triangle' }, { name: 'Zosma', x: 58, y: 47, role: 'orbit' }, { name: 'Adhafera', x: 28, y: 24, role: 'orbit' }],
    lines: [[0, 2], [2, 4], [2, 3], [3, 1]] },
  virgo: { name: 'Virgo', sanskrit: 'Kanya', sym: '♍', const: 'Virginis', compat: { sign: 'taurus', score: 88 },
    stars: [{ name: 'Spica', x: 70, y: 74, role: 'anchor' }, { name: 'Vindemiatrix', x: 22, y: 26, role: 'balance' }, { name: 'Porrima', x: 46, y: 50, role: 'triangle' }, { name: 'Heze', x: 60, y: 59, role: 'orbit' }, { name: 'Zaniah', x: 34, y: 61, role: 'orbit' }],
    lines: [[0, 3], [3, 2], [2, 1], [2, 4]] },
  libra: { name: 'Libra', sanskrit: 'Tula', sym: '♎', const: 'Librae', compat: { sign: 'gemini', score: 79 },
    stars: [{ name: 'Zubeneschamali', x: 44, y: 21, role: 'anchor' }, { name: 'Brachium', x: 19, y: 70, role: 'balance' }, { name: 'Zubenelgenubi', x: 34, y: 53, role: 'triangle' }, { name: 'Gamma Lib', x: 60, y: 38, role: 'orbit' }, { name: 'Upsilon Lib', x: 67, y: 59, role: 'orbit' }],
    lines: [[0, 2], [2, 1], [0, 3], [3, 4]] },
  scorpio: { name: 'Scorpio', sanskrit: 'Vrishchika', sym: '♏', const: 'Scorpii', compat: { sign: 'cancer', score: 85 },
    stars: [{ name: 'Antares', x: 34, y: 30, role: 'anchor' }, { name: 'Shaula', x: 78, y: 75, role: 'balance' }, { name: 'Graffias', x: 20, y: 18, role: 'triangle' }, { name: 'Dschubba', x: 28, y: 23, role: 'orbit' }, { name: 'Lesath', x: 84, y: 66, role: 'orbit' }],
    lines: [[0, 2], [2, 3], [0, 1], [1, 4]] },
  sagittarius: { name: 'Sagittarius', sanskrit: 'Dhanu', sym: '♐', const: 'Sagittarii', compat: { sign: 'aries', score: 76 },
    stars: [{ name: 'Kaus Australis', x: 56, y: 74, role: 'anchor' }, { name: 'Nunki', x: 72, y: 34, role: 'balance' }, { name: 'Kaus Borealis', x: 36, y: 44, role: 'triangle' }, { name: 'Kaus Media', x: 46, y: 58, role: 'orbit' }, { name: 'Ascella', x: 64, y: 56, role: 'orbit' }],
    lines: [[0, 3], [3, 2], [4, 1], [0, 4]] },
  capricorn: { name: 'Capricorn', sanskrit: 'Makara', sym: '♑', const: 'Capricorni', compat: { sign: 'taurus', score: 83 },
    stars: [{ name: 'Deneb Algedi', x: 74, y: 37, role: 'anchor' }, { name: 'Algedi', x: 14, y: 27, role: 'balance' }, { name: 'Nashira', x: 62, y: 31, role: 'triangle' }, { name: 'Dabih', x: 22, y: 33, role: 'orbit' }, { name: 'Zeta Cap', x: 50, y: 56, role: 'orbit' }],
    lines: [[0, 2], [2, 3], [3, 1], [2, 4]] },
  aquarius: { name: 'Aquarius', sanskrit: 'Kumbha', sym: '♒', const: 'Aquarii', compat: { sign: 'gemini', score: 80 },
    stars: [{ name: 'Sadalsuud', x: 30, y: 27, role: 'anchor' }, { name: 'Albali', x: 62, y: 64, role: 'balance' }, { name: 'Sadalmelik', x: 58, y: 31, role: 'triangle' }, { name: 'Sadachbia', x: 46, y: 48, role: 'orbit' }, { name: 'Ancha', x: 50, y: 57, role: 'orbit' }],
    lines: [[0, 2], [2, 3], [3, 4], [4, 1]] },
  pisces: { name: 'Pisces', sanskrit: 'Meena', sym: '♓', const: 'Piscium', compat: { sign: 'scorpio', score: 77 },
    stars: [{ name: 'Eta Piscium', x: 38, y: 25, role: 'anchor' }, { name: 'Alrescha', x: 64, y: 50, role: 'balance' }, { name: 'Gamma Psc', x: 74, y: 31, role: 'triangle' }, { name: 'Omega Psc', x: 20, y: 40, role: 'orbit' }, { name: 'Iota Psc', x: 32, y: 65, role: 'orbit' }],
    lines: [[0, 2], [0, 3], [0, 1], [1, 4]] }
}

function getZodiacKey(date: Date): SignKey {
  const m = date.getMonth() + 1, d = date.getDate()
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
  const supabase = createClient()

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
  const [calMonth, setCalMonth] = useState(5) // June 2003

  const [toastMsg, setToastMsg] = useState('')
  const [toastType, setToastType] = useState('')
  const [feedback, setFeedback] = useState('Add your first photo.')
  const [placeholder, setPlaceholder] = useState('')
  const [nameFocused, setNameFocused] = useState(false)
  const [justLit, setJustLit] = useState<number | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const starCanvasRef = useRef<HTMLCanvasElement>(null)
  const lineCanvasRef = useRef<HTMLCanvasElement>(null)
  const matchCanvasRef = useRef<HTMLCanvasElement>(null)
  const constBoxRef = useRef<HTMLDivElement>(null)
  
  const mousePos = useRef({ x: 0, y: 0 })
  const starsRef = useRef<StarParticle[]>([])
  const shootersRef = useRef<ShooterParticle[]>([])
  const lineTRef = useRef(0)

  const filledCount = photos.filter(Boolean).length
  const nextSlotIndex = photos.findIndex(p => !p)
  const zodiacKey = dob ? getZodiacKey(dob) : null
  const zodiac = zodiacKey ? SIGNS[zodiacKey] : null
  const compatZodiac = zodiac ? SIGNS[zodiac.compat.sign] : null
  const isReady = Boolean(dob && name.trim().length >= 2 && filledCount >= 2)

  // ─── INIT DATA & AUTH ───
  useEffect(() => {
    let isMounted = true

    async function load() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!isMounted) return

        if (!user) {
          router.replace('/login')
          return
        }

        setUserId(user.id)

        const [profRes, dobRes] = await Promise.all([
          supabase.from('profiles').select('name, photos').eq('id', user.id).maybeSingle(),
          supabase.from('profile_birthdates').select('dob').eq('user_id', user.id).maybeSingle()
        ])
        if (!isMounted) return

        if (profRes.data?.name) setName(profRes.data.name)
        if (profRes.data?.photos?.length) {
          const next: Array<string | null> = [null, null, null, null, null]
          profRes.data.photos.slice(0, 5).forEach((url: string, i: number) => next[i] = url)
          setPhotos(next)
        }
        if (dobRes.data?.dob) {
          const d = new Date(dobRes.data.dob)
          setDob(d)
          setCalYear(d.getFullYear())
          setCalMonth(d.getMonth())
        }
      } catch {
        if (isMounted) {
          showToast('Could not load your profile. Please retry.', 'err')
        }
      }
    }

    load()

    return () => {
      isMounted = false
    }
  }, [supabase, router])

  // ─── TYPEWRITER PLACEHOLDER ───
  useEffect(() => {
    let pi = 0, pc = 0, del = false
    let pt: ReturnType<typeof setTimeout> | null = null

    function typePH() {
      if (nameFocused) return
      const t = PH_NAMES[pi]
      if (!del) {
        pc++; setPlaceholder(t.slice(0, pc))
        if (pc >= t.length) { del = true; pt = setTimeout(typePH, 1900); return }
      } else {
        pc--; setPlaceholder(t.slice(0, pc))
        if (pc === 0) { del = false; pi = (pi + 1) % PH_NAMES.length }
      }
      pt = setTimeout(typePH, del ? 52 : 100)
    }
    pt = setTimeout(typePH, 1400)
    return () => {
      if (pt) clearTimeout(pt)
    }
  }, [nameFocused])

  // ─── TOAST & FEEDBACK ───
  function showToast(msg: string, type: 'steel' | 'warm' | 'sage' | 'err' | '' = '') {
    setToastMsg(msg); setToastType(type)
    setTimeout(() => setToastMsg(''), 3200)
  }

  useEffect(() => {
    if (filledCount === 0) setFeedback('Add your first photo.')
    else if (filledCount === 1) setFeedback('Anchor star placed.')
    else if (filledCount === 2) setFeedback('Structure locked.')
    else if (filledCount === 3) setFeedback('Layer added.')
    else setFeedback('Outer orbit formed.')
  }, [filledCount])

  // ─── CANVAS: STARFIELD & LINES ───
  useEffect(() => {
    const cv = starCanvasRef.current; const cx = cv?.getContext('2d')
    const lc = lineCanvasRef.current; const lx = lc?.getContext('2d')
    if (!cv || !cx || !lc || !lx) return

    function rcv() {
      cv!.width = window.innerWidth; cv!.height = window.innerHeight
      if (constBoxRef.current) { lc!.width = constBoxRef.current.offsetWidth; lc!.height = constBoxRef.current.offsetHeight }
    }
    rcv(); window.addEventListener('resize', rcv)
    const handleMouseMove = (e: MouseEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY }
    }
    window.addEventListener('mousemove', handleMouseMove)

    // Init stars
    const cols = ['rgba(234,224,208,', 'rgba(200,185,160,', 'rgba(184,168,144,', 'rgba(220,200,170,']
    const wts = [.55, .26, .12, .07]
    const n = Math.floor((cv.width * cv.height) / 3500)
    starsRef.current = Array.from({ length: n }).map(() => {
      const r = Math.random(); let a = 0, ci = 0
      for (let j = 0; j < wts.length; j++) { a += wts[j]; if (r <= a) { ci = j; break } }
      return { x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 1.1 + .18, al: Math.random() * .45 + .07, ts: Math.random() * .014 + .004, td: Math.random() > .5 ? 1 : -1, dr: (Math.random() - .5) * .09, col: cols[ci] }
    })

    let animationId: number, sT = 0
    function loop() {
      // Starfield
      cx!.clearRect(0, 0, cv!.width, cv!.height)
      starsRef.current.forEach(s => {
        s.al += s.ts * s.td; if (s.al > .72 || s.al < .05) s.td *= -1
        s.x += s.dr; if (s.x > cv!.width + 4) s.x = -4; if (s.x < -4) s.x = cv!.width + 4
        const dx = s.x - mousePos.current.x, dy = s.y - mousePos.current.y, d = Math.sqrt(dx * dx + dy * dy)
        const g = d < 100 ? (1 - d / 100) * .38 : 0
        cx!.beginPath(); cx!.arc(s.x, s.y, s.r + g * 1.8, 0, Math.PI * 2)
        if (g > .12) { cx!.shadowBlur = 5 + g * 8; cx!.shadowColor = s.col + '0.7)' } else cx!.shadowBlur = 0
        cx!.fillStyle = `${s.col}${Math.min(s.al + g, .95)})`; cx!.fill(); cx!.shadowBlur = 0
      })
      sT++; if (sT > 280 + Math.random() * 160) {
        const fl = Math.random() > .5
        shootersRef.current.push({ x: fl ? -20 : cv!.width + 20, y: Math.random() * cv!.height * .45, vx: fl ? 3 + Math.random() * 4.5 : -(3 + Math.random() * 4.5), vy: .7 + Math.random() * 2, life: 1, dec: .013 + Math.random() * .009 })
        sT = 0
      }
      for (let i = shootersRef.current.length - 1; i >= 0; i--) {
        const s = shootersRef.current[i], tl = 50 + Math.random() * 35, spd = Math.abs(s.vx)
        const g2 = cx!.createLinearGradient(s.x, s.y, s.x - s.vx * (tl / spd), s.y - s.vy * (tl / spd))
        g2.addColorStop(0, `rgba(220,205,180,${s.life * .85})`); g2.addColorStop(.4, `rgba(184,168,144,${s.life * .28})`); g2.addColorStop(1, 'transparent')
        cx!.beginPath(); cx!.moveTo(s.x, s.y); cx!.lineTo(s.x - s.vx * (tl / spd), s.y - s.vy * (tl / spd))
        cx!.strokeStyle = g2; cx!.lineWidth = 1.2 * s.life; cx!.stroke()
        s.x += s.vx; s.y += s.vy; s.life -= s.dec; if (s.life <= 0) shootersRef.current.splice(i, 1)
      }

      // Constellation Lines
      if (lc!.width > 0 && zodiac) {
        lx!.clearRect(0, 0, lc!.width, lc!.height)
        lineTRef.current += .008
        const bw = lc!.width, bh = lc!.height

        zodiac.lines.forEach(([a, b]) => {
          const sa = zodiac.stars[a], sb = zodiac.stars[b]
          const x1 = (sa.x / 100) * bw, y1 = (sa.y / 100) * bh, ex = (sb.x / 100) * bw, ey = (sb.y / 100) * bh
          const isLit = photos[a] && photos[b]

          if (isLit) {
            const t = lineTRef.current + (a * b)
            const p1 = Math.sin(t) * .5 + .5, p2 = Math.sin(t * 1.4 + 1) * .5 + .5
            const r1 = Math.round(184 + p1 * 30), g1 = Math.round(168 + p1 * 20), b1 = Math.round(144 - p1 * 20)
            const r2 = Math.round(158 + p2 * 30), g2 = Math.round(173 + p2 * 15), b2 = Math.round(160 - p2 * 10)

            const grad = lx!.createLinearGradient(x1, y1, ex, ey)
            grad.addColorStop(0, `rgba(${r1},${g1},${b1},0.04)`); grad.addColorStop(.18, `rgba(${r1},${g1},${b1},0.78)`)
            grad.addColorStop(.5, `rgba(${r2},${g2},${b2},0.88)`); grad.addColorStop(.82, `rgba(${r1},${g1},${b1},0.78)`)
            grad.addColorStop(1, `rgba(${r1},${g1},${b1},0.04)`)

            lx!.beginPath(); lx!.moveTo(x1, y1); lx!.lineTo(ex, ey); lx!.strokeStyle = `rgba(${r1},${g1},${b1},0.1)`; lx!.lineWidth = 5; lx!.stroke()
            lx!.beginPath(); lx!.moveTo(x1, y1); lx!.lineTo(ex, ey); lx!.strokeStyle = grad; lx!.lineWidth = 1.2; lx!.shadowBlur = 5; lx!.shadowColor = `rgba(${r1},${g1},${b1},0.5)`; lx!.stroke(); lx!.shadowBlur = 0
          } else {
            const grad = lx!.createLinearGradient(x1, y1, ex, ey)
            grad.addColorStop(0, 'rgba(184,168,144,0.02)'); grad.addColorStop(.5, 'rgba(184,168,144,0.1)'); grad.addColorStop(1, 'rgba(184,168,144,0.02)')
            lx!.beginPath(); lx!.moveTo(x1, y1); lx!.lineTo(ex, ey); lx!.strokeStyle = grad; lx!.lineWidth = .7; lx!.stroke()
          }
        })
      }
      animationId = requestAnimationFrame(loop)
    }
    loop()
    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener('resize', rcv)
      window.removeEventListener('mousemove', handleMouseMove)
    }
  }, [zodiac, photos])

  // ─── MATCH CANVAS ───
  useEffect(() => {
    if (!zodiac || !compatZodiac || !matchCanvasRef.current) return
    const mc = matchCanvasRef.current; const mctx = mc.getContext('2d'); if (!mctx) return
    mc.width = mc.parentElement?.offsetWidth || 300; mc.height = 82
    const w = mc.width, h = mc.height; mctx.clearRect(0, 0, w, h)

    function drawC(d: SignDef, ox: number, oy: number, sx: number, sy: number, ca: string, cb: string, alpha: number) {
      d.lines.forEach(([a, b]) => {
        const s1 = d.stars[a], s2 = d.stars[b]
        const x1 = s1.x / 100 * w * sx + ox, y1 = s1.y / 100 * h * sy + oy, x2 = s2.x / 100 * w * sx + ox, y2 = s2.y / 100 * h * sy + oy
        const g = mctx!.createLinearGradient(x1, y1, x2, y2)
        g.addColorStop(0, ca.replace('~', String(alpha * .4))); g.addColorStop(.5, cb.replace('~', String(alpha))); g.addColorStop(1, ca.replace('~', String(alpha * .4)))
        mctx!.beginPath(); mctx!.moveTo(x1, y1); mctx!.lineTo(x2, y2); mctx!.strokeStyle = g; mctx!.lineWidth = 1.1; mctx!.shadowBlur = 3; mctx!.shadowColor = cb.replace('~', '0.5'); mctx!.stroke(); mctx!.shadowBlur = 0
      })
      d.stars.forEach(s => {
        const cx2 = s.x / 100 * w * sx + ox, cy2 = s.y / 100 * h * sy + oy, rr = s.role === 'anchor' ? 4 : 2
        const sg = mctx!.createRadialGradient(cx2, cy2, 0, cx2, cy2, rr + 2)
        sg.addColorStop(0, cb.replace('~', String(alpha))); sg.addColorStop(1, 'transparent')
        mctx!.beginPath(); mctx!.arc(cx2, cy2, rr, 0, Math.PI * 2); mctx!.fillStyle = sg; mctx!.fill()
      })
    }
    drawC(zodiac, w * .03, h * .06, .52, .88, 'rgba(184,168,144,~)', 'rgba(212,196,172,~)', .8)
    drawC(compatZodiac, w * .42, h * .06, .52, .88, 'rgba(158,173,160,~)', 'rgba(184,200,188,~)', .7)

    mctx.font = '8px "DM Sans"'; mctx.letterSpacing = '1px'
    mctx.fillStyle = 'rgba(106,154,184,0.4)'; mctx.fillText(`${zodiac.sym} ${zodiac.name}`, 5, h - 6)
    mctx.fillStyle = 'rgba(74,122,106,0.4)'; mctx.fillText(`${compatZodiac.sym} ${compatZodiac.name}`, w * .45, h - 6)
  }, [zodiac, compatZodiac])


  // ─── FILE UPLOAD ───
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || pendingSlot === null || !userId) return

    if (!file.type.startsWith('image/')) {
      showToast('Please choose an image file.', 'err')
      e.target.value = ''
      return
    }

    if (file.size > MAX_PHOTO_BYTES) {
      showToast('Photo must be under 8MB.', 'err')
      e.target.value = ''
      return
    }

    setUploading(true)
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `${userId}/constellation-${Date.now()}-${pendingSlot}.${ext}`
    
    const { error } = await supabase.storage.from('avatars').upload(path, file, {
      cacheControl: '3600',
      upsert: false
    })
    if (error) {
      setUploading(false)
      e.target.value = ''
      showToast('Upload failed. Try again.', 'err')
      return
    }

    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    setPhotos(prev => { const n = [...prev]; n[pendingSlot] = data.publicUrl; return n })
    
    setJustLit(pendingSlot); setTimeout(() => setJustLit(null), 800)
    
    const role = zodiac!.stars[pendingSlot].role
    showToast(role === 'anchor' ? 'Anchor star placed.' : role === 'balance' ? 'Balance added.' : role === 'triangle' ? 'Structure locked.' : 'Layer added.', 'steel')
    setPendingSlot(null)
    setUploading(false)
    e.target.value = ''
  }

  // ─── SUBMIT ───
  async function handleContinue() {
    if (!isReady || saving || uploading || !userId || !zodiacKey || !dob) {
      if (!dob) return showToast('Enter your date of birth first.', 'err')
      if (name.trim().length < 2) return showToast('Enter your name first.', 'err')
      if (filledCount < 2) return showToast('Add at least 2 photos to continue.', 'err')
      return
    }
    setSaving(true)
    const cleaned = photos.filter(Boolean) as string[]
    const [pRes, dRes] = await Promise.all([
      supabase.from('profiles').upsert({ id: userId, name: name.trim(), photos: cleaned, onboarding_completed: false, is_visible: true }, { onConflict: 'id' }),
      supabase.from('profile_birthdates').upsert({ user_id: userId, dob: dob.toISOString().split('T')[0], zodiac_sign: zodiacKey }, { onConflict: 'user_id' })
    ])
    if (pRes.error || dRes.error) { setSaving(false); return showToast('Could not save details. Please retry.', 'err') }
    router.push('/onboarding/details')
  }

  // ─── CALENDAR LOGIC ───
  const dayCells = useMemo(() => {
    const cells: { d: number, mo: number }[] = []
    const fd = new Date(calYear, calMonth, 1).getDay(), dInM = new Date(calYear, calMonth + 1, 0).getDate(), dInP = new Date(calYear, calMonth, 0).getDate()
    for (let i = fd - 1; i >= 0; i--) cells.push({ d: dInP - i, mo: -1 })
    for (let d = 1; d <= dInM; d++) cells.push({ d, mo: 0 })
    const rem = (7 - cells.length % 7) % 7
    for (let d = 1; d <= rem; d++) cells.push({ d, mo: 1 })
    return cells
  }, [calYear, calMonth])

  function selectDay(d: number) {
    const selected = new Date(calYear, calMonth, d)
    setDob(selected); setCalOpen(false); setCalMode('days')
    const key = getZodiacKey(selected)
    if (key !== zodiacKey) setPhotos([null, null, null, null, null]) // Reset on new sign
    showToast(`${SIGNS[key].sym} ${SIGNS[key].name} — ${SIGNS[key].sanskrit}`, 'warm')
  }

  return (
    <>
      {/* ─── CUSTOM CSS FROM HTML ─── */}
      <style dangerouslySetInnerHTML={{ __html: `
        :root {
          --brass: #B8A890; --brass-bright: #D4C8B0; --brass-dim: #5E4A30;
          --brass-border: rgba(184,168,144,0.2); --brass-lit: rgba(184,168,144,0.48);
          --ash: #9EADA0; --ash-bright: #B8C8BC;
          --ember: #C87A4A; --ember-bright: #E09468;
          --dark: #0A0704; --dark-card: rgba(16,11,6,0.92);
          --cream: #EAE0D0; --cream-dim: rgba(234,224,208,0.7);
        }
        .bg-gradient-mesh { background: radial-gradient(ellipse 70% 50% at 50% -5%, rgba(80,50,20,0.5) 0%, transparent 65%), radial-gradient(ellipse 40% 35% at 5% 85%, rgba(100,80,40,0.07) 0%, transparent 55%), radial-gradient(ellipse 35% 30% at 95% 70%, rgba(60,40,15,0.1) 0%, transparent 50%), linear-gradient(180deg, rgba(10,7,4,0.05) 0%, rgba(10,7,4,0.98) 100%); }
        .grain-overlay { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='280' height='280'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='280' height='280' filter='url(%23n)' opacity='0.09'/%3E%3C/svg%3E"); mix-blend-mode: overlay; opacity: 0.28; }
        @keyframes fadeUp { to { opacity: 1; transform: translateY(0); } }
        @keyframes cardBloom { to { opacity: 1; transform: translateY(0) scale(1); } }
        .anim-fadeUp-1 { opacity: 0; transform: translateY(-12px); animation: fadeUp 0.6s ease 0.1s forwards; }
        .anim-fadeUp-2 { opacity: 0; transform: translateY(10px); animation: fadeUp 0.6s ease 0.22s forwards; }
        .anim-fadeUp-3 { opacity: 0; transform: translateY(12px); animation: fadeUp 0.7s ease 0.35s forwards; }
        .anim-cardBloom-1 { opacity: 0; transform: translateY(14px) scale(0.98); animation: cardBloom 0.85s cubic-bezier(0.34,1.56,0.64,1) 0.5s forwards; }
        .anim-cardBloom-2 { opacity: 0; transform: translateY(14px) scale(0.98); animation: cardBloom 0.85s cubic-bezier(0.34,1.56,0.64,1) 0.65s forwards; }
        .anim-fadeUp-4 { opacity: 0; transform: translateY(14px); animation: fadeUp 0.7s ease 0.8s forwards; }
        .anim-fadeUp-5 { opacity: 0; animation: fadeUp 0.7s ease 1s forwards; }
        .anim-fadeUp-6 { opacity: 0; animation: fadeUp 0.7s ease 1.2s forwards; }
        
        .dob-card::before, .name-card::before, .sign-reveal::before, .match-preview::before { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; }
        .dob-card::before { background: linear-gradient(135deg, rgba(184,168,144,0.05) 0%, transparent 55%); }
        .name-card::before { background: linear-gradient(135deg, rgba(200,122,74,0.04) 0%, transparent 55%); }
        .sign-reveal::before { background: linear-gradient(135deg, rgba(184,168,144,0.04) 0%, rgba(158,173,160,0.03) 100%); }
        .match-preview::before { background: linear-gradient(135deg, rgba(158,173,160,0.03) 0%, rgba(184,168,144,0.02) 100%); }
        
        .const-box::after { content: ''; position: absolute; inset: 0; pointer-events: none; border-radius: 18px; background: radial-gradient(ellipse at 50% 50%, transparent 50%, rgba(10,7,4,0.7) 100%); }
        @keyframes nextPulse { 0%,100% { box-shadow: 0 0 0 0 rgba(184,168,144,0); border-color: rgba(184,168,144,0.32); } 50% { box-shadow: 0 0 0 6px rgba(184,168,144,0.08), 0 0 18px rgba(184,168,144,0.2); border-color: rgba(184,168,144,0.55); } }
        @keyframes dimPulse { 0%,100% { box-shadow: none; border-color: rgba(184,168,144,0.1); } 50% { box-shadow: 0 0 0 2px rgba(184,168,144,0.04); border-color: rgba(184,168,144,0.18); } }
        @keyframes flashIn { 0% { opacity: 1; transform: scale(0); } 40% { opacity: .7; transform: scale(1.4); } 100% { opacity: 0; transform: scale(1.8); } }
        @keyframes btnFlow { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
        .cta-btn::before { content: ''; position: absolute; inset: 0; border-radius: 50px; background: linear-gradient(105deg, var(--brass-bright) 0%, var(--brass) 40%, var(--ash-bright) 75%, var(--brass-bright) 100%); background-size: 250% 100%; opacity: 0; transition: opacity .45s; animation: btnFlow 5s ease infinite; }
        .cta-btn.ready::before { opacity: 1; }
      `}} />

      <div className="fixed inset-0 bg-[#0A0704] text-[#EAE0D0] font-sans overflow-x-hidden selection:bg-[#B8A890]/30 pb-20">
        <canvas ref={starCanvasRef} className="fixed inset-0 z-0 pointer-events-none" />
        <div className="fixed inset-0 z-[1] pointer-events-none bg-gradient-mesh" />
        <div className="fixed inset-0 z-[2] pointer-events-none grain-overlay" />

        <div className="relative z-[3] min-h-screen flex justify-center w-full">
          <div className="w-full max-w-[390px] flex flex-col items-center">
            
            {/* ── TOPBAR ── */}
            <div className="w-full flex items-center justify-between px-5 pt-12 anim-fadeUp-1">
              <button onClick={() => router.push('/login')} className="flex items-center gap-1.5 bg-[#100b06]/55 backdrop-blur-[20px] border border-[#eae0d0]/10 rounded-full py-2 px-4 text-[#eae0d0]/75 text-[13px] font-normal transition hover:bg-[#181109]/75 hover:text-[#EAE0D0] hover:border-[#eae0d0]/25">
                ← Back
              </button>
              <span className="font-display-premium text-[17px] tracking-[4px] text-[#eae0d0]/55 lowercase">connexa</span>
            </div>

            {/* ── STEPS ── */}
            <div className="mt-5 flex flex-col items-center gap-2 anim-fadeUp-2">
              <span className="text-[9.5px] tracking-[3px] uppercase text-[#B8A890]/70 font-medium">Step 1 of 4 — Identity</span>
              <div className="flex gap-1.5">
                <div className="h-0.5 rounded-sm transition-all duration-500 w-10 bg-gradient-to-r from-[#B8A890] to-[#D4C8B0] shadow-[0_0_6px_rgba(184,168,144,0.4)]" />
                <div className="w-[22px] h-0.5 rounded-sm bg-[#B8A890]/10" />
                <div className="w-[22px] h-0.5 rounded-sm bg-[#B8A890]/10" />
                <div className="w-[22px] h-0.5 rounded-sm bg-[#B8A890]/10" />
              </div>
            </div>

            {/* ── HEADLINE ── */}
            <div className="mt-7 px-6 text-center anim-fadeUp-3">
              <h1 className="font-serif text-[32px] font-semibold leading-[1.2] text-[#EAE0D0] tracking-[-0.4px]">Let's map<br/>who you are.</h1>
              <p className="mt-2.5 text-[14px] font-light text-[#EAE0D0]/70 leading-[1.65] tracking-[0.1px]">Your photos don't sit in a grid.<br/>They form a constellation.</p>
            </div>

            {/* ── DOB CARD ── */}
            <div className={`dob-card mt-6 w-[calc(100%-36px)] bg-[#100b06]/90 backdrop-blur-[28px] border rounded-2xl p-5 relative overflow-hidden transition-all duration-350 anim-cardBloom-1 ${calOpen ? 'border-[#B8A890]/50 shadow-[0_0_0_1px_rgba(184,168,144,0.1),0_8px_40px_rgba(0,0,0,0.45)]' : 'border-[#B8A890]/20'}`}>
              <div className="text-[9px] tracking-[2.5px] uppercase text-[#5E4A30] font-medium mb-2.5">Date of birth</div>
              <div className="flex items-center justify-between cursor-pointer py-0.5 select-none" onClick={() => setCalOpen(!calOpen)}>
                <span className={`font-serif text-[20px] tracking-[-0.1px] transition-colors duration-300 ${dob ? 'text-[#EAE0D0]' : 'text-[#EAE0D0]/30'}`}>
                  {dob ? `${dob.getDate()} ${MONTHS_SHORT[dob.getMonth()]} ${dob.getFullYear()}` : 'Select your date of birth'}
                </span>
                <span className={`text-[#B8A890]/45 flex items-center transition-all duration-300 ${calOpen ? 'rotate-180 text-[#B8A890]' : ''}`}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 5L7 9L11 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </span>
              </div>
              <div className="mt-2 text-[12px] text-[#EAE0D0]/50 font-light">Your constellation is derived from this.</div>
            </div>

            {/* ── CALENDAR WRAPPER ── */}
            <div className={`w-[calc(100%-36px)] overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${calOpen ? 'max-h-[400px] opacity-100 mt-2' : 'max-h-0 opacity-0 mt-0'}`}>
              <div className="bg-[#100b06]/90 backdrop-blur-[32px] saturate-[1.3] border border-[#B8A890]/20 rounded-[18px] shadow-[0_16px_48px_rgba(0,0,0,0.55),0_0_0_1px_rgba(184,168,144,0.06)] overflow-hidden">
                <div className="flex items-center justify-between px-[18px] pt-4 pb-3 border-b border-[#B8A890]/10">
                  <button onClick={() => { if(calMode==='days') { setCalMonth(m => m===0 ? 11 : m-1); if(calMonth===0) setCalYear(y => y-1) } else if(calMode==='years') setCalYear(y => Math.max(MIN_YEAR, y-1)) }} className="w-[30px] h-[30px] rounded-full border border-[#B8A890]/20 bg-[#B8A890]/5 text-[#B8A890] flex items-center justify-center hover:bg-[#B8A890]/10 hover:border-[#B8A890]/50 transition-all">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M8 2L4 6L8 10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => setCalMode(m => m==='months' ? 'days' : 'months')} className="font-serif text-[16px] font-semibold text-[#EAE0D0] hover:text-[#D4C8B0] transition-colors">{MONTHS[calMonth]}</button>
                    <span className="text-[#B8A890]/30 text-[14px]">·</span>
                    <button onClick={() => setCalMode(m => m==='years' ? 'days' : 'years')} className="font-serif text-[16px] font-semibold text-[#EAE0D0] hover:text-[#D4C8B0] transition-colors">{calYear}</button>
                  </div>
                  <button onClick={() => { if(calMode==='days') { setCalMonth(m => m===11 ? 0 : m+1); if(calMonth===11) setCalYear(y => y+1) } else if(calMode==='years') setCalYear(y => Math.min(MAX_YEAR, y+1)) }} className="w-[30px] h-[30px] rounded-full border border-[#B8A890]/20 bg-[#B8A890]/5 text-[#B8A890] flex items-center justify-center hover:bg-[#B8A890]/10 hover:border-[#B8A890]/50 transition-all">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M4 2L8 6L4 10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </button>
                </div>

                {calMode === 'years' && (
                  <div className="grid grid-cols-4 p-3 gap-1.5 max-h-[220px] overflow-y-auto [&::-webkit-scrollbar]:w-[3px] [&::-webkit-scrollbar-thumb]:bg-[#B8A890]/20 [&::-webkit-scrollbar-thumb]:rounded-sm">
                    {Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }).map((_, i) => {
                      const y = MAX_YEAR - i
                      return <button key={y} onClick={() => { setCalYear(y); setCalMode('months') }} className={`py-2 px-1 rounded-lg text-[12.5px] border transition-all ${y === calYear ? 'bg-[#B8A890]/15 text-[#D4C8B0] border-[#B8A890]/30' : 'text-[#EAE0D0]/70 border-transparent hover:bg-[#B8A890]/10 hover:text-[#EAE0D0]'}`}>{y}</button>
                    })}
                  </div>
                )}

                {calMode === 'months' && (
                  <div className="grid grid-cols-3 p-3 gap-1.5">
                    {MONTHS.map((m, i) => (
                      <button key={m} onClick={() => { setCalMonth(i); setCalMode('days') }} className={`py-2.5 px-1 rounded-[10px] text-[14px] font-serif italic border transition-all ${i === calMonth ? 'bg-[#B8A890]/15 text-[#D4C8B0] border-[#B8A890]/30' : 'text-[#EAE0D0]/70 border-transparent hover:bg-[#B8A890]/10 hover:text-[#EAE0D0]'}`}>{m}</button>
                    ))}
                  </div>
                )}

                {calMode === 'days' && (
                  <div>
                    <div className="grid grid-cols-7 pt-2.5 px-3.5 pb-1.5 gap-0.5">
                      {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => <span key={d} className="text-center text-[10px] tracking-[1.5px] uppercase text-[#B8A890]/55 font-medium">{d}</span>)}
                    </div>
                    <div className="grid grid-cols-7 px-3.5 pb-2.5 gap-0.5">
                      {dayCells.map((c, i) => {
                        const isToday = c.mo===0 && c.d===new Date().getDate() && calMonth===new Date().getMonth() && calYear===new Date().getFullYear()
                        const isSel = dob && c.mo===0 && c.d===dob.getDate() && calMonth===dob.getMonth() && calYear===dob.getFullYear()
                        const disabled = c.mo!==0 || new Date(calYear, calMonth, c.d) > new Date()
                        return (
                          <button key={i} disabled={disabled} onClick={() => selectDay(c.d)} className={`aspect-square rounded-full flex items-center justify-center text-[13.5px] relative transition-all duration-200 ${c.mo !== 0 || disabled ? 'text-[#EAE0D0]/10' : isSel ? 'bg-gradient-to-br from-[#B8A890] to-[#5E4A30] text-[#EAE0D0] font-medium shadow-[0_0_0_2px_rgba(184,168,144,0.22),0_4px_14px_rgba(184,168,144,0.22)]' : 'text-[#EAE0D0]/80 hover:bg-[#B8A890]/10 hover:text-[#EAE0D0]'} ${isToday && !isSel ? 'after:content-[""] after:absolute after:bottom-1 after:left-1/2 after:-translate-x-1/2 after:w-[3px] after:h-[3px] after:rounded-full after:bg-[#B8A890]' : ''}`}>
                            {c.d}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between px-[18px] pt-3 pb-4 border-t border-[#B8A890]/10">
                  <button onClick={() => { setDob(null); setPhotos([null,null,null,null,null]); setCalOpen(false) }} className="text-[11.5px] text-[#EAE0D0]/30 tracking-[0.5px] hover:text-[#EAE0D0]/65 transition-colors">Clear selection</button>
                </div>
              </div>
            </div>

            {/* ── SIGN REVEAL ── */}
            <div className={`sign-reveal w-[calc(100%-36px)] flex items-center justify-between bg-[#100b06]/90 backdrop-blur-[24px] border border-[#B8A890]/20 rounded-[14px] px-[18px] py-3.5 mt-3 relative overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${zodiac ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2 scale-95 pointer-events-none absolute'}`}>
              <div className="flex flex-col gap-1 z-10">
                <span className="text-[8.5px] tracking-[3px] uppercase text-[#B8A890]/75 font-medium">Derived from your date of birth</span>
                <div className="flex items-baseline gap-2.5">
                  <span className="font-serif text-[23px] font-semibold text-[#EAE0D0] tracking-[-0.2px]">{zodiac?.name || '—'}</span>
                  <span className="font-serif text-[14px] italic text-[#D4C8B0] tracking-[0.4px]">{zodiac?.sanskrit || ''}</span>
                </div>
              </div>
              <div className="w-[46px] h-[46px] rounded-full bg-[radial-gradient(circle_at_38%_35%,rgba(184,168,144,0.18)_0%,rgba(184,168,144,0.04)_100%)] border-[1.5px] border-[#B8A890]/30 flex items-center justify-center font-serif text-[22px] text-[#D4C8B0] shadow-[0_0_18px_rgba(184,168,144,0.14)] z-10 select-none">
                {zodiac?.sym || '—'}
              </div>
            </div>

            {/* ── NAME CARD ── */}
            <div className={`name-card mt-3.5 w-[calc(100%-36px)] bg-[#100b06]/90 backdrop-blur-[28px] border rounded-[16px] px-5 py-[18px] relative overflow-hidden transition-all duration-350 anim-cardBloom-2 ${nameFocused ? 'border-[#C87A4A]/40 shadow-[0_0_0_1px_rgba(200,122,74,0.07),0_8px_40px_rgba(0,0,0,0.45)]' : 'border-[#B8A890]/20'}`}>
              <div className="text-[9px] tracking-[2.5px] uppercase text-[#5E4A30] font-medium mb-2.5">Your name</div>
              <input value={name} onChange={e => setName(e.target.value)} onFocus={() => setNameFocused(true)} onBlur={() => setNameFocused(false)} className="w-full bg-transparent border-none outline-none font-serif text-[26px] text-[#EAE0D0] tracking-[-0.2px] placeholder:text-[#EAE0D0]/20 placeholder:italic" placeholder={placeholder} maxLength={26} spellCheck={false} />
              <div className="mt-2 text-[12px] text-[#EAE0D0]/50 font-light">This anchors your constellation.</div>
            </div>

            {/* ── CONSTELLATION STAGE ── */}
            <div className={`const-stage mt-5 w-[calc(100%-36px)] anim-fadeUp-4 ${zodiac ? 'block' : 'hidden'}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[9px] tracking-[2.5px] uppercase text-[#B8A890]/55 font-medium">{zodiac?.const} — your constellation</span>
                <span className="text-[12px] text-[#B8A890]/60"><b className="text-[#D4C8B0] font-medium">{filledCount}</b>/5 lit</span>
              </div>

              <div ref={constBoxRef} className="const-box relative w-full aspect-video bg-[radial-gradient(ellipse_at_50%_50%,rgba(18,12,6,0.98)_0%,rgba(10,7,4,1)_100%)] border border-[#B8A890]/20 rounded-[18px] overflow-hidden">
                <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-serif text-[150px] leading-none pointer-events-none z-[1] select-none transition-all duration-[2s] ${filledCount >= 2 ? 'text-[#B8A890]/10 drop-shadow-[0_0_100px_rgba(184,168,144,0.1)]' : 'text-[#B8A890]/5'}`}>
                  {zodiac?.sym}
                </div>
                <canvas ref={lineCanvasRef} className="absolute inset-0 w-full h-full z-[2]" />

                {zodiac?.stars.map((s, i) => {
                  const sz = s.role === 'anchor' ? 64 : s.role === 'balance' ? 52 : 48
                  const isFilled = Boolean(photos[i])
                  const isNext = i === nextSlotIndex
                  
                  return (
                    <div key={i}>
                      <div onClick={() => { setPendingSlot(i); fileInputRef.current?.click() }} className={`absolute -translate-x-1/2 -translate-y-1/2 z-[3] cursor-pointer transition-transform duration-250 ease-[cubic-bezier(0.34,1.56,0.64,1)] pslot ${isFilled ? 'filled' : ''} ${isNext ? 'next-up' : ''}`} style={{ width: sz, height: sz, left: `${s.x}%`, top: `${s.y}%` }} data-role={s.role}>
                        <div className={`w-full h-full rounded-full bg-[radial-gradient(circle_at_40%_35%,rgba(24,16,8,0.95)_0%,rgba(12,8,4,0.98)_100%)] border border-[#B8A890]/20 flex items-center justify-center relative overflow-hidden transition-all duration-400 pslot-inner`}>
                          <img src={photos[i] || ''} className={`absolute inset-0 w-full h-full object-cover rounded-full transition-opacity duration-500 ${isFilled ? 'opacity-100' : 'opacity-0'}`} />
                          <div className={`text-[16px] text-[#B8A890]/30 font-light pointer-events-none transition-all duration-250 ${isFilled ? 'opacity-0' : 'opacity-100'} ${s.role==='anchor' ? 'text-[20px]' : ''}`}>+</div>
                          {justLit === i && <div className={`absolute inset-0 rounded-full opacity-0 pointer-events-none fill-flash ${s.role==='anchor' ? 'bg-[radial-gradient(circle,rgba(200,122,74,0.55)_0%,transparent_70%)]' : 'bg-[radial-gradient(circle,rgba(184,168,144,0.5)_0%,transparent_70%)]'}`} style={{ animation: 'flashIn 0.7s ease forwards' }} />}
                          <div className={`absolute -bottom-4 left-1/2 -translate-x-1/2 text-[7.5px] tracking-[1.5px] uppercase whitespace-nowrap font-sans transition-colors duration-400 ${isFilled ? (s.role==='anchor' ? 'text-[#C87A4A]/65' : 'text-[#B8A890]/55') : (s.role==='anchor' ? 'text-[#C87A4A]/40' : 'text-[#B8A890]/30')}`}>
                            {s.role.charAt(0).toUpperCase() + s.role.slice(1)}
                          </div>
                        </div>
                      </div>
                      <div className={`absolute z-[6] pointer-events-none font-serif italic text-[8.5px] tracking-[0.4px] whitespace-nowrap transition-all duration-500 ${isFilled ? (s.role==='anchor' ? 'text-[#C87A4A]/75' : 'text-[#B8A890]/70') : 'text-[#B8A890]/30'}`} style={{ left: `calc(${s.x}% - 28px)`, top: `calc(${s.y}% + ${sz/2 + 6}px)` }}>
                        {s.name}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="mt-2.5 min-h-[18px] flex items-center justify-between">
                <span className="text-[12px] text-[#D4C8B0] tracking-[0.3px] transition-all">{feedback}</span>
                <span className="text-[11.5px] text-[#EAE0D0]/45 italic">{filledCount > 0 && filledCount < 3 ? 'Constellations feel clearer with 3+ photos.' : ''}</span>
              </div>
            </div>

            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />

            {/* ── CTA ── */}
            <div className="mt-5 w-[calc(100%-36px)] anim-fadeUp-5">
              <button onClick={handleContinue} disabled={!isReady || saving || uploading} className={`cta-btn ${isReady && !saving && !uploading ? 'ready' : ''}`}>
                <span className="relative z-[1] flex items-center justify-center gap-2">
                  {saving ? 'Saving...' : uploading ? 'Uploading...' : 'Continue'} <span className="arr">→</span>
                </span>
              </button>
              <div className={`mt-3 text-center transition-opacity duration-600 ${isReady ? 'opacity-100' : 'opacity-0'}`}>
                <p className="text-[12px] text-[#D4C8B0] tracking-[0.3px]">Your constellation is visible.</p>
                <span className="text-[11px] text-[#EAE0D0]/70 block mt-1">You can keep refining it anytime.</span>
              </div>
            </div>

            {/* ── MATCH PREVIEW ── */}
            <div className={`match-preview mt-5 w-[calc(100%-36px)] bg-[#100b06]/90 backdrop-blur-[20px] border border-[#9EADA0]/20 rounded-[16px] px-5 py-[18px] relative overflow-hidden anim-fadeUp-6 ${zodiac && isReady ? 'block' : 'hidden'}`}>
              <div className="flex items-center gap-2 mb-2.5">
                <div className="w-[5px] h-[5px] rounded-full bg-[#9EADA0]" />
                <span className="text-[8.5px] tracking-[2px] uppercase text-[#9EADA0]/50 font-medium">When you connect — what overlaps</span>
              </div>
              <div className="text-[11.5px] text-[#EAE0D0]/40 leading-[1.55] mb-3.5 font-light">Two constellations align on a match. The shared geometry tells its own story.</div>
              <div className="relative w-full h-[82px] rounded-xl bg-[#0A0704]/95 border border-[#9EADA0]/10 overflow-hidden">
                <canvas ref={matchCanvasRef} className="absolute inset-0 w-full h-full" />
              </div>
              <div className="flex items-center justify-between mt-3">
                <span className="text-[9.5px] text-[#EAE0D0]/30 tracking-[0.3px]">Geometric affinity</span>
                <div className="flex-1 mx-3.5 h-0.5 bg-[#EAE0D0]/5 rounded-sm overflow-hidden">
                  <div className="h-full rounded-sm bg-gradient-to-r from-[#B8A890] to-[#B8C8BC] transition-all duration-[1.8s] ease-[cubic-bezier(0.4,0,0.2,1)] delay-[2.5s]" style={{ width: zodiac ? `${zodiac.compat.score}%` : '0%' }} />
                </div>
                <span className="font-serif text-[17px] font-semibold text-[#B8C8BC]">{zodiac?.compat.score || '—'}%</span>
              </div>
            </div>

            <div className="mt-3.5 text-[11px] text-[#D8E0E8]/15 text-center cursor-pointer pb-5 tracking-[0.5px] hover:text-[#D8E0E8]/35 transition-colors">Complete this later</div>

          </div>
        </div>

        {/* ── TOAST ── */}
        <div className={`fixed bottom-7 left-1/2 -translate-x-1/2 bg-[#0c0804]/95 backdrop-blur-[16px] border rounded-full px-5 py-2.5 text-[12px] whitespace-nowrap z-[500] transition-all duration-400 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${toastMsg ? 'translate-y-0 opacity-100' : 'translate-y-[70px] opacity-0'} ${toastType==='steel'?'border-[#B8A890] text-[#D4C8B0]':toastType==='warm'?'border-[#C87A4A] text-[#E09468]':toastType==='sage'?'border-[#9EADA0] text-[#B8C8BC]':toastType==='err'?'border-[#B4503C]/50 text-[#DC826E]/90':'border-[#B8A890]/20 text-[#EAE0D0]'}`}>
          {toastMsg}
        </div>
      </div>
    </>
  )
}
