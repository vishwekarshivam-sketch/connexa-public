'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { BackIcon, OpenArrowIcon, OrbitsIcon, IntentStudyIcon, ShiftProposalIcon, TemporaryRetentionIcon, InterestsClusterIcon, TopicExchangeIcon, HotScoreIcon, ChatThemeRomanticIcon } from '@/components/icons'
import { useSFX } from '@/lib/sfx'
import { useReducedMotion } from '@/lib/animation/useReducedMotion'
import {
  isPoolSchemaMissingError,
  markPoolOnboardingStep,
  omitPoolSchemaFields,
  parseOnboardingQueryContext,
  resolvePoolForWrite,
  withOnboardingContext,
} from '@/lib/pool-onboarding'
import styles from './onboarding-curriculars.module.css'

type Neb = { id: 'technical' | 'arts' | 'frequency' | 'social'; name: string; sub: string; clubs: string[] }
type FieldType = 'nso' | 'ncc' | 'nss'

type StarParticle = { x: number; y: number; r: number; al: number; ts: number; td: 1 | -1; dr: number; col: string }
type ShooterParticle = { x: number; y: number; vx: number; vy: number; life: number; dec: number }

const NEBS: Neb[] = [
  {
    id: 'technical',
    name: 'Technical Belt',
    sub: 'Engineering · Robotics · Astronomy',
    clubs: ['Team Rakshak', 'Team Endeavour', 'Krittika (Astronomy)', "Tinkerers' Lab", 'IITB Racing', 'Aeromodelling Club', 'Robotics Club', 'Electronics Club', 'Web & Coding Club', 'Enactus IITB', 'iGEM IITB'],
  },
  {
    id: 'arts',
    name: 'Arts Nebula',
    sub: 'Theatre · Dance · Film · Visual Arts',
    clubs: ['Fourth Wall', 'Vaani', 'Rang Biraang', 'Abhivyakti', 'Filmi Circle', 'Photography Club', 'Fine Arts Club', 'Unmaad', 'Literary Arts Club', 'Nukkad'],
  },
  {
    id: 'frequency',
    name: 'Frequency Band',
    sub: 'Music · Culture · Debate · Quiz',
    clubs: ['Music Club', 'Shunya', 'Cult Council', 'Mood Indigo Council', 'Salsa Club', 'Debating Society', 'Quiz Club'],
  },
  {
    id: 'social',
    name: 'Social Orbit',
    sub: 'Community · Welfare · Entrepreneurship',
    clubs: ['Abhyuday', 'Aastha', 'STAB', 'Student Wellness Centre', 'Mentorship Programme', 'Insight IITB', 'Entrepreneurship Cell'],
  },
]

const FIELD_SUB: Record<FieldType, { opts: string[] }> = {
  nso: { opts: ['Cricket', 'Football', 'Basketball', 'Swimming', 'Badminton', 'Tennis', 'Volleyball', 'Table Tennis', 'Athletics', 'Hockey', 'Squash', 'Weightlifting', 'Chess', 'Gymnastics', 'Cycling'] },
  ncc: { opts: ['Army Wing', 'Naval Wing', 'Air Wing'] },
  nss: { opts: [] },
}

const MAX_CLUBS = 4

function clubKey(nebId: Neb['id'], club: string) {
  return `${nebId}::${club}`
}

function abbrev(name: string) {
  if (name.length <= 6) return name.toUpperCase()
  const words = name.split(/\s+/)
  if (words.length >= 2) return words.map((w) => w[0]).join('').toUpperCase().slice(0, 4)
  return name.slice(0, 4).toUpperCase()
}

function parseKey(key: string) {
  const [nebId, ...rest] = key.split('::')
  return { nebId: nebId as Neb['id'], clubName: rest.join('::') }
}

export default function OnboardingCurricularsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const sfx = useSFX()
  const reduced = useReducedMotion()

  const [userId, setUserId] = useState<string | null>(null)
  const [activeNeb, setActiveNeb] = useState<Neb['id']>('technical')
  const [search, setSearch] = useState('')
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [fieldType, setFieldType] = useState<FieldType | null>(null)
  const [fieldSub, setFieldSub] = useState<string | null>(null)
  const [toast, setToast] = useState<{ msg: string; type: '' | 'gold' | 'err' | 'ember' }>({ msg: '', type: '' })
  const [saving, setSaving] = useState(false)

  const [overlayActive, setOverlayActive] = useState(false)
  const [overlayDimmed, setOverlayDimmed] = useState(false)
  const [mapLayerShown, setMapLayerShown] = useState(false)
  const [typeoutText, setTypeoutText] = useState('')
  const [showSubType, setShowSubType] = useState(false)
  const [showMapContinue, setShowMapContinue] = useState(false)

  const starCanvasRef = useRef<HTMLCanvasElement>(null)
  const orbitCanvasRef = useRef<HTMLCanvasElement>(null)
  const starMapCanvasRef = useRef<HTMLCanvasElement>(null)
  const orbitAnimRef = useRef<number | null>(null)
  const starMapAnimRef = useRef<number | null>(null)
  const mousePos = useRef({ x: 0, y: 0 })
  const starsRef = useRef<StarParticle[]>([])
  const shootersRef = useRef<ShooterParticle[]>([])
  const timersRef = useRef<number[]>([])

  const activeNebData = useMemo(() => NEBS.find((n) => n.id === activeNeb) ?? NEBS[0], [activeNeb])

  const selectedClubs = useMemo(
    () => selectedKeys.map((k) => ({ key: k, ...parseKey(k) })),
    [selectedKeys],
  )

  const fieldOk = Boolean(fieldType && (fieldType === 'nss' || fieldSub))
  const clubOk = selectedKeys.length >= 1
  const ready = fieldOk && clubOk

  const visibleClubs = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return activeNebData.clubs
    return activeNebData.clubs.filter((c) => c.toLowerCase().includes(q))
  }, [activeNebData, search])

  function showToast(msg: string, type: '' | 'gold' | 'err' | 'ember' = '') {
    setToast({ msg, type })
    const t = window.setTimeout(() => setToast({ msg: '', type: '' }), 3000)
    timersRef.current.push(t)
  }

  useEffect(() => {
    let mounted = true
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!mounted) return
      if (!user) {
        router.replace('/login')
        return
      }
      setUserId(user.id)

      const { data } = await supabase
        .from('profiles')
        .select('interests, clubs, field_activity_type, field_activity_sub')
        .eq('id', user.id)
        .maybeSingle()

      if (!mounted || !data) return

      const clubs = (Array.isArray(data.clubs) && data.clubs.length ? data.clubs : data.interests ?? []) as string[]
      const mapped: string[] = []
      for (const c of clubs) {
        const neb = NEBS.find((n) => n.clubs.includes(c))
        if (neb) mapped.push(clubKey(neb.id, c))
        if (mapped.length >= MAX_CLUBS) break
      }
      setSelectedKeys(mapped)
      if (mapped[0]) setActiveNeb(parseKey(mapped[0]).nebId)

      const ft = data.field_activity_type as FieldType | null
      if (ft && ['nso', 'ncc', 'nss'].includes(ft)) setFieldType(ft)
      if (data.field_activity_sub) setFieldSub(data.field_activity_sub)
    }

    load()
    return () => {
      mounted = false
      timersRef.current.forEach((t) => clearTimeout(t))
      if (orbitAnimRef.current) cancelAnimationFrame(orbitAnimRef.current)
      if (starMapAnimRef.current) cancelAnimationFrame(starMapAnimRef.current)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (reduced) return
    const canvas = starCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)
    const onMouse = (e: MouseEvent) => { mousePos.current = { x: e.clientX, y: e.clientY } }
    window.addEventListener('mousemove', onMouse)

    const cols = ['rgba(244,240,232,', 'rgba(232,201,106,', 'rgba(168,159,212,', 'rgba(122,184,200,']
    const w = [0.5, 0.3, 0.13, 0.07]
    const n = Math.floor((canvas.width * canvas.height) / 3800)
    starsRef.current = Array.from({ length: n }).map(() => {
      const r = Math.random()
      let a = 0
      let ci = 0
      for (let i = 0; i < w.length; i += 1) {
        a += w[i]
        if (r <= a) { ci = i; break }
      }
      return { x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: Math.random() * 1.1 + 0.18, al: Math.random() * 0.45 + 0.07, ts: Math.random() * 0.013 + 0.004, td: Math.random() > 0.5 ? 1 : -1, dr: (Math.random() - 0.5) * 0.09, col: cols[ci] }
    })

    let sT = 0
    let anim = 0
    const loop = () => {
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
        const g = d < 100 ? (1 - d / 100) * 0.35 : 0
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r + g * 1.6, 0, Math.PI * 2)
        ctx.fillStyle = `${s.col}${Math.min(s.al + g, 0.95)})`
        ctx.fill()
      }
      sT += 1
      if (sT > 320) {
        const fl = Math.random() > 0.5
        shootersRef.current.push({ x: fl ? -20 : canvas.width + 20, y: Math.random() * canvas.height * 0.45, vx: fl ? 3 + Math.random() * 4.5 : -(3 + Math.random() * 4.5), vy: 0.7 + Math.random() * 2, life: 1, dec: 0.013 + Math.random() * 0.009 })
        sT = 0
      }
      for (let i = shootersRef.current.length - 1; i >= 0; i -= 1) {
        const s = shootersRef.current[i]
        const tl = 50
        const sp = Math.abs(s.vx)
        const g2 = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * (tl / sp), s.y - s.vy * (tl / sp))
        g2.addColorStop(0, `rgba(232,201,106,${s.life * 0.85})`)
        g2.addColorStop(0.4, `rgba(168,159,212,${s.life * 0.25})`)
        g2.addColorStop(1, 'transparent')
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(s.x - s.vx * (tl / sp), s.y - s.vy * (tl / sp))
        ctx.strokeStyle = g2
        ctx.lineWidth = 1.2 * s.life
        ctx.stroke()
        s.x += s.vx
        s.y += s.vy
        s.life -= s.dec
        if (s.life <= 0) shootersRef.current.splice(i, 1)
      }
      anim = requestAnimationFrame(loop)
    }
    loop()

    return () => {
      cancelAnimationFrame(anim)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMouse)
    }
  }, [reduced])

  function toggleClub(nebId: Neb['id'], name: string) {
    const key = clubKey(nebId, name)
    if (selectedKeys.includes(key)) {
      setSelectedKeys((prev) => prev.filter((k) => k !== key))
      showToast(`${name} removed`)
      return
    }
    if (selectedKeys.length >= MAX_CLUBS) {
      showToast('4 clubs maximum — swap one out', 'err')
      return
    }
    setSelectedKeys((prev) => [...prev, key])
    showToast(name, 'gold')
  }

  function clearAll() {
    setSelectedKeys([])
    setFieldType(null)
    setFieldSub(null)
    showToast('Cleared — start fresh')
  }

  function handleFieldType(next: FieldType) {
    sfx.onboardingCurricularsFieldSelect()
    if (fieldType === next) {
      setFieldType(null)
      setFieldSub(null)
      return
    }
    setFieldType(next)
    setFieldSub(next === 'nss' ? 'NSS Unit' : null)
  }

  function launchOrbitAnimation() {
    sfx.onboardingCurricularsOrbitReveal()
    setMapLayerShown(false)
    setTypeoutText('')
    setShowSubType(false)
    setShowMapContinue(false)
    setOverlayActive(true)
    requestAnimationFrame(() => setOverlayDimmed(true))

    if (orbitAnimRef.current) cancelAnimationFrame(orbitAnimRef.current)
    if (starMapAnimRef.current) cancelAnimationFrame(starMapAnimRef.current)

    const orbitCanvas = orbitCanvasRef.current
    if (orbitCanvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const vw = window.innerWidth
      const vh = window.innerHeight
      orbitCanvas.width = Math.floor(vw * dpr)
      orbitCanvas.height = Math.floor(vh * dpr)
      const ctx = orbitCanvas.getContext('2d')
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

        const cx = vw / 2
        const cy = vh / 2
        const outerR = Math.min(vw, vh) * 0.29
        const innerR = outerR * 0.42

        const orbiters = Array.from({ length: 18 }).map((_, i) => ({
          ring: i % 2 === 0 ? outerR : innerR,
          baseAngle: (Math.PI * 2 * i) / 18,
          speed: (i % 2 === 0 ? 0.0013 : -0.0017) + (Math.random() - 0.5) * 0.0005,
          size: i % 2 === 0 ? 1.8 + Math.random() * 1.4 : 1.3 + Math.random() * 1.2,
          phase: Math.random() * Math.PI * 2,
          hue: i % 3 === 0 ? 'rgba(232,201,106,' : i % 3 === 1 ? 'rgba(168,159,212,' : 'rgba(122,184,200,',
        }))

        const dust = Array.from({ length: 44 }).map(() => ({
          x: cx + (Math.random() - 0.5) * outerR * 1.9,
          y: cy + (Math.random() - 0.5) * outerR * 1.9,
          r: Math.random() * 0.9 + 0.35,
          a: Math.random() * 0.2 + 0.08,
          p: Math.random() * Math.PI * 2,
        }))

        let t = 0
        const drawOrbit = () => {
          t += 1
          ctx.clearRect(0, 0, vw, vh)

          const halo = ctx.createRadialGradient(cx, cy, innerR * 0.1, cx, cy, outerR * 1.25)
          halo.addColorStop(0, 'rgba(232,201,106,0.08)')
          halo.addColorStop(0.35, 'rgba(232,201,106,0.03)')
          halo.addColorStop(1, 'rgba(232,201,106,0)')
          ctx.fillStyle = halo
          ctx.fillRect(0, 0, vw, vh)

          ctx.beginPath()
          ctx.arc(cx, cy, outerR, 0, Math.PI * 2)
          ctx.strokeStyle = 'rgba(232,201,106,0.36)'
          ctx.lineWidth = 2.1
          ctx.stroke()

          ctx.beginPath()
          ctx.arc(cx, cy, innerR, 0, Math.PI * 2)
          ctx.strokeStyle = 'rgba(232,201,106,0.54)'
          ctx.lineWidth = 2.4
          ctx.stroke()

          for (const d of dust) {
            const pulse = 0.65 + Math.sin(t * 0.022 + d.p) * 0.35
            ctx.beginPath()
            ctx.arc(d.x, d.y, d.r + pulse * 0.22, 0, Math.PI * 2)
            ctx.fillStyle = `rgba(244,240,232,${d.a * pulse})`
            ctx.fill()
          }

          for (const star of orbiters) {
            const angle = star.baseAngle + t * star.speed
            const x = cx + Math.cos(angle) * star.ring
            const y = cy + Math.sin(angle) * star.ring
            const tailA = angle - Math.sign(star.speed) * 0.085
            const tx = cx + Math.cos(tailA) * star.ring
            const ty = cy + Math.sin(tailA) * star.ring
            const pulse = 0.6 + Math.sin(t * 0.05 + star.phase) * 0.4

            ctx.beginPath()
            ctx.moveTo(tx, ty)
            ctx.lineTo(x, y)
            ctx.strokeStyle = `${star.hue}${0.16 + pulse * 0.18})`
            ctx.lineWidth = 1.2
            ctx.stroke()

            ctx.beginPath()
            ctx.arc(x, y, star.size + pulse * 0.8, 0, Math.PI * 2)
            ctx.fillStyle = `${star.hue}${0.38 + pulse * 0.42})`
            ctx.fill()
          }

          orbitAnimRef.current = requestAnimationFrame(drawOrbit)
        }

        drawOrbit()
      }
    }

    const mapCanvas = starMapCanvasRef.current
    if (mapCanvas) {
      const rect = mapCanvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const mw = Math.max(1, rect.width)
      const mh = Math.max(1, rect.height)
      mapCanvas.width = Math.floor(mw * dpr)
      mapCanvas.height = Math.floor(mh * dpr)
      const mapCtx = mapCanvas.getContext('2d')
      if (mapCtx) {
        mapCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
        const mx = mw / 2
        const my = mh / 2
        const ringOuter = Math.min(mw, mh) * 0.4
        const ringInner = ringOuter * 0.56
        const points = Array.from({ length: 14 }).map((_, i) => ({
          ring: i % 2 === 0 ? ringOuter : ringInner,
          base: (Math.PI * 2 * i) / 14,
          speed: i % 2 === 0 ? 0.0024 : -0.0031,
          r: 1.5 + Math.random() * 1.2,
          phase: Math.random() * Math.PI * 2,
          col: i % 4 === 0 ? 'rgba(168,159,212,' : i % 4 === 1 ? 'rgba(122,184,200,' : 'rgba(232,201,106,',
        }))

        let mt = 0
        const drawMap = () => {
          mt += 1
          mapCtx.clearRect(0, 0, mw, mh)

          const bg = mapCtx.createRadialGradient(mx, my, ringInner * 0.1, mx, my, ringOuter * 1.3)
          bg.addColorStop(0, 'rgba(9,8,12,0.08)')
          bg.addColorStop(1, 'rgba(9,8,12,0.42)')
          mapCtx.fillStyle = bg
          mapCtx.fillRect(0, 0, mw, mh)

          mapCtx.beginPath()
          mapCtx.arc(mx, my, ringOuter, 0, Math.PI * 2)
          mapCtx.strokeStyle = 'rgba(232,201,106,0.22)'
          mapCtx.lineWidth = 1.3
          mapCtx.stroke()

          mapCtx.beginPath()
          mapCtx.arc(mx, my, ringInner, 0, Math.PI * 2)
          mapCtx.strokeStyle = 'rgba(232,201,106,0.34)'
          mapCtx.lineWidth = 1.2
          mapCtx.stroke()

          for (const p of points) {
            const ang = p.base + mt * p.speed
            const x = mx + Math.cos(ang) * p.ring
            const y = my + Math.sin(ang) * p.ring
            const glow = 0.55 + Math.sin(mt * 0.07 + p.phase) * 0.45
            mapCtx.beginPath()
            mapCtx.arc(x, y, p.r + glow * 0.6, 0, Math.PI * 2)
            mapCtx.fillStyle = `${p.col}${0.32 + glow * 0.4})`
            mapCtx.fill()
          }

          starMapAnimRef.current = requestAnimationFrame(drawMap)
        }

        drawMap()
      }
    }

    const a = window.setTimeout(() => setMapLayerShown(true), 900)
    const b = window.setTimeout(() => {
      const text = 'orbit.mapped.'
      let i = 0
      const it = window.setInterval(() => {
        i += 1
        setTypeoutText(text.slice(0, i))
        if (i >= text.length) window.clearInterval(it)
      }, 60)
      timersRef.current.push(it)
    }, 1400)
    const c = window.setTimeout(() => setShowSubType(true), 2400)
    const d = window.setTimeout(() => setShowMapContinue(true), 3000)
    timersRef.current.push(a, b, c, d)
  }

  async function handleContinue() {
    if (!ready || saving || !userId) {
      if (!fieldOk) showToast('Pick your field activity first', 'err')
      else if (!clubOk) showToast('Add at least 1 club', 'err')
      return
    }

    const clubs = selectedClubs.map((s) => s.clubName)
    setSaving(true)
    const { data: currentProfile, error: currentProfileError } = await supabase
      .from('profiles')
      .select('pool_onboarding, primary_pool, looking_for')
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
    })
    const nextPoolOnboarding = markPoolOnboardingStep(
      (currentProfile as { pool_onboarding?: unknown } | null)?.pool_onboarding || null,
      'A.curriculars',
    )

    const profilePayload: Record<string, unknown> = {
      id: userId,
      field_activity_type: fieldType,
      field_activity_sub: fieldSub,
      clubs,
      interests: clubs,
      pool_onboarding: nextPoolOnboarding,
      is_visible: true,
    }
    if (!onboardingContext.isSecondary) {
      profilePayload.primary_pool = primaryPool
      profilePayload.looking_for = (currentProfile as { looking_for?: string | null } | null)?.looking_for || 'dating'
      profilePayload.onboarding_completed = false
    }
    const safeProfilePayload = isPoolSchemaMissingError(currentProfileError)
      ? omitPoolSchemaFields(profilePayload)
      : profilePayload

    const { error } = await supabase.from('profiles').upsert(safeProfilePayload, { onConflict: 'id' })

    if (error) {
      setSaving(false)
      showToast('Could not save your orbit map. Try again.', 'err')
      return
    }

    launchOrbitAnimation()
    setSaving(false)
  }

  function handleMapContinue() {
    if (orbitAnimRef.current) cancelAnimationFrame(orbitAnimRef.current)
    if (starMapAnimRef.current) cancelAnimationFrame(starMapAnimRef.current)
    const onboardingContext = parseOnboardingQueryContext({
      ctx: searchParams.get('ctx'),
      pool: searchParams.get('pool'),
    })
    router.push(withOnboardingContext('/onboarding/prompts', onboardingContext))
  }

  const nebSelectedCount = selectedClubs.filter((s) => s.nebId === activeNeb).length
  const hasSomething = selectedKeys.length > 0 || fieldType

  return (
    <div className={`onb-curriculars ${styles.scope} ${reduced ? 'reduced-motion' : ''}`}>
      <canvas id="starCanvas" ref={starCanvasRef} />
      <div className="bg" />
      <div className="grain" />

      <div id="app"><div className="phone">
        <div className="topbar motion-enter-1">
          <button
            className="back-btn"
            onClick={() =>
              router.push(
                withOnboardingContext(
                  '/onboarding/campus',
                  parseOnboardingQueryContext({
                    ctx: searchParams.get('ctx'),
                    pool: searchParams.get('pool'),
                  }),
                ),
              )
            }
          >
            <BackIcon size={12} /> Back
          </button>
          <span className="logo">connexa</span>
        </div>

        <div className="stepbar motion-enter-1">
          <span className="step-lbl">Step 3 of 5 — Orbits</span>
          <div className="step-dots">
            <div className="sdot done" /><div className="sdot done" /><div className="sdot active" /><div className="sdot" /><div className="sdot" />
          </div>
        </div>

        <div className="headline-block">
          <h1 className="motion-enter-2">Find your<br /><em>orbit.</em></h1>
          <p className="motion-enter-3">Clubs place you in the campus universe.<br />Pick up to 4, and your field activity.</p>
        </div>

        <div className="tray-wrap motion-enter-4">
          <div className="sec-lbl">Your constellation</div>
          <div className="tray-card">
            <div className="tray-row">
              <div className="field-slot">
                <div className={`field-gem ${fieldType ? 'filled' : ''}`} id="fieldGem"><span className="field-gem-inner">{fieldType ? abbrev(fieldSub || fieldType.toUpperCase()) : <OrbitsIcon size={14} active />}</span></div>
                <span className="field-gem-lbl">{fieldType ? fieldType.toUpperCase() : 'Field'}</span>
              </div>
              <div className="tray-divider" />
              <div className="club-slots">
                {[0, 1, 2, 3].map((i) => {
                  const item = selectedClubs[i]
                  return (
                    <div className="club-slot" key={i}>
                      <div className={`club-star ${item ? 'filled' : ''}`}><span className="club-star-abbr">{item ? abbrev(item.clubName) : '+'}</span></div>
                      <span className="club-star-lbl">{item ? (item.clubName.length > 12 ? `${item.clubName.slice(0, 11)}…` : item.clubName) : `Club ${i + 1}`}</span>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="tray-status">
              <span className={`tray-count ${selectedKeys.length > 0 || fieldOk ? 'lit' : ''}`}>{selectedKeys.length} of 4 clubs · field {fieldOk ? '✓' : 'unset'}</span>
              <span className={`tray-clear ${hasSomething ? 'show' : ''}`} onClick={clearAll}>Clear all</span>
            </div>
          </div>
        </div>

        <div className="field-wrap motion-enter-4">
          <div className="sec-lbl">Field Activity — pick one (mandatory)</div>
          <div className="field-type-row">
            {(['nso', 'ncc', 'nss'] as FieldType[]).map((ft) => (
              <div className={`ftype ${fieldType === ft ? 'sel' : ''}`} data-ft={ft} key={ft} onClick={() => handleFieldType(ft)}>
                <span className="ftype-icon">{ft === 'nso' ? <IntentStudyIcon size={14} /> : ft === 'ncc' ? <ShiftProposalIcon size={14} /> : <TemporaryRetentionIcon size={14} />}</span>
                <span className="ftype-name">{ft.toUpperCase()}</span>
                <span className="ftype-sub">{ft === 'nso' ? 'National Sports Org.' : ft === 'ncc' ? 'National Cadet Corps' : 'National Service Scheme'}</span>
              </div>
            ))}
          </div>
          <div className={`sub-picker ${fieldType && FIELD_SUB[fieldType].opts.length ? 'open' : ''}`}>
            <div className="sub-picker-inner">
              {fieldType && FIELD_SUB[fieldType].opts.map((opt) => (
                <div key={opt} className={`schip ${fieldSub === opt ? 'sel' : ''}`} onClick={() => { setFieldSub(opt); sfx.onboardingCurricularsFieldSelect(); showToast(`${fieldType.toUpperCase()} · ${opt}`, 'ember') }}>{opt}</div>
              ))}
            </div>
          </div>
        </div>

        <div className="clubs-wrap motion-enter-4">
          <div className="sec-lbl">Clubs — 1 minimum · 4 maximum</div>
          <input className="search-input" type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search clubs…" autoComplete="off" />

          <div className="tab-strip" style={{ marginTop: 12 }}>
            {NEBS.map((neb) => (
              <div key={neb.id} className={`tab ${activeNeb === neb.id ? 'active' : ''}`} data-neb={neb.id} onClick={() => { setActiveNeb(neb.id); sfx.onboardingCurricularsNebulaTab(neb.id) }}>
                {neb.id === 'technical' ? <InterestsClusterIcon size={13} /> : neb.id === 'arts' ? <TopicExchangeIcon size={13} /> : neb.id === 'frequency' ? <HotScoreIcon size={13} /> : <ChatThemeRomanticIcon size={13} />} {neb.id === 'technical' ? 'Technical' : neb.id === 'arts' ? 'Arts' : neb.id === 'frequency' ? 'Frequency' : 'Social'}
              </div>
            ))}
          </div>

          <div className="chip-panel">
            <div className="neb-header">
              <span className="neb-name">{activeNebData.name}</span>
              <span className="neb-sub">{activeNebData.sub}</span>
              <span className="neb-count">{nebSelectedCount > 0 ? `${nebSelectedCount} selected` : ''}</span>
            </div>
            <div className="chip-grid">
              {visibleClubs.length === 0 && <span style={{ fontFamily: 'DM Sans, sans-serif', fontSize: 12, color: 'var(--t4)', fontStyle: 'italic' }}>No clubs found for "{search}"</span>}
              {visibleClubs.map((name) => {
                const key = clubKey(activeNeb, name)
                const isSel = selectedKeys.includes(key)
                const disabled = !isSel && selectedKeys.length >= MAX_CLUBS
                return (
                  <div key={name} className={`chip ${isSel ? 'sel' : ''} ${disabled ? 'disabled' : ''}`} data-neb={activeNeb} onClick={() => !disabled && toggleClub(activeNeb, name)}>{name}</div>
                )
              })}
            </div>
          </div>
          <div className="clubs-hint">
            {selectedKeys.length >= MAX_CLUBS ? '4 clubs selected · swap to change' : selectedKeys.length === 0 ? '1 minimum required · tap to toggle' : `${MAX_CLUBS - selectedKeys.length} more slot${MAX_CLUBS - selectedKeys.length !== 1 ? 's' : ''} available`}
          </div>
        </div>

        <div className="spacer" />
      </div></div>

      <div className="cta-wrap motion-enter-5">
        <button className={`cta-btn ${ready ? 'ready' : ''}`} onClick={handleContinue} disabled={saving}>
          <div className="cta-bevel" />
          <span>{saving ? 'Saving…' : 'Continue'} <span className="arr"><OpenArrowIcon size={12} active tone={ready ? 'dark' : 'light'} /></span></span>
        </button>
        <div className={`cta-sub show`} style={ready ? { color: 'var(--star-mid)' } : undefined}>
          {ready ? `${selectedKeys.length} club${selectedKeys.length !== 1 ? 's' : ''} · ${fieldType?.toUpperCase()}${fieldSub ? ` · ${fieldSub}` : ''} · orbit set` : `Need ${!fieldOk && !clubOk ? 'field activity and at least 1 club' : !fieldOk ? 'field activity' : 'at least 1 club'} to continue`}
        </div>
      </div>
      <div className={`toast ${toast.type} ${toast.msg ? 'show' : ''}`}>{toast.msg}</div>

      <div id="orbitOverlay" className={`${overlayActive ? 'active' : ''} ${overlayDimmed ? 'dimmed' : ''}`}>
        <canvas id="orbitCanvas" ref={orbitCanvasRef} />
        <div id="burstFlash" />
        <div id="starMapLayer" className={mapLayerShown ? 'show' : ''}>
          <canvas id="starMapCanvas" width={680} height={680} ref={starMapCanvasRef} />
          <div className="map-typeout">{typeoutText}</div>
          <div className={`map-sub-typeout ${showSubType ? 'show' : ''}`}>your constellation is written</div>
          <button className={`map-continue ${showMapContinue ? 'show' : ''}`} onClick={handleMapContinue}>Enter Step 4 <OpenArrowIcon size={12} active tone="dark" /></button>
        </div>
      </div>
    </div>
  )
}
