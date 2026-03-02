'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { BackIcon, PulseIcon, HotScoreIcon, AvatarOrbIcon, CloseIcon } from '@/components/icons'
import styles from './discover-deepfield.module.css'
import { corridorAlignmentScore } from '@/lib/study'
import { isPoolComplete, isPoolSchemaMissingError, onboardingEntryForPool } from '@/lib/pool-onboarding'

type MatchPool = 'A' | 'B'

type DropState = {
  is_frozen: boolean
  freeze_until: string | null
  next_drop_at: string | null
  weekend_key: string | null
}

type PromptResponse = {
  q_num?: number
  pool_id?: string
  pool_name?: string
  category?: string
  question?: string
  answer?: string
}

type Profile = {
  id: string
  name: string | null
  year?: string | null
  department?: string | null
  programme?: string | null
  hostel?: string | null
  field_activity_type?: string | null
  field_activity_sub?: string | null
  clubs?: string[] | null
  interests?: string[] | null
  photos?: string[] | null
  prompt_responses?: PromptResponse[] | null
  corridor_prefs?: Record<string, unknown> | null
  reliability_score?: number | null
  score?: number
  is_dummy?: boolean
}

type GalaxyParticle = {
  lx: number
  ly: number
  size: number
  opacity: number
  twinkle: number
  twinkleSpeed: number
  core?: boolean
}

type GalaxyProfile = {
  index: number
  profile: Profile
  vx: number
  vy: number
  numStars: number
  rotation: number
  rotSpeed: number
  baseRadius: number
  arms: number
  pulse: number
  pulseSpeed: number
  particles: GalaxyParticle[]
  col: string
}

type AmbientStar = {
  x: number
  y: number
  r: number
  op: number
  col: string
  tw: number
  tws: number
}

const FIELD_SIZE = 3200
const POOL_COLS: Record<string, string> = {
  technical: '#7ab8c8',
  arts: '#c87878',
  frequency: '#a89fd4',
  social: '#8ab87a',
  field: '#e09030',
}

const CLASS_MAP: Record<string, string> = {
  'a,b': 'Vega-class Signal',
  'a,c': 'Lyra-class Signal',
  'a,e': 'Lyra-class Signal',
  'b,c': 'Orion-class Signal',
  'b,e': 'Void-class Signal',
  'c,d': 'Antares-class Signal',
  'd,e': 'Pulsar-class Signal',
  'a,b,c': 'Orion-class Signal',
  'a,b,e': 'Zenith-class Signal',
  'b,c,e': 'Orion-class Signal',
  'a,c,e': 'Lyra-class Signal',
  'a,d,e': 'Sirius-class Signal',
  'b,c,d': 'Antares-class Signal',
  'a,b,c,d': 'Nova-class Signal',
  'a,b,c,d,e': 'Zenith-class Signal',
}

const DUMMY_DISCOVER_PROFILES: Profile[] = [
  {
    id: 'dummy-aavya',
    name: 'Aavya',
    year: 'Y2',
    department: 'Computer Science & Engineering',
    programme: 'BTech',
    hostel: 'Hostel 8',
    field_activity_type: 'Institute',
    field_activity_sub: 'Tech Team',
    clubs: ['Web and Coding Club', 'Design Cell'],
    interests: ['systems', 'ui', 'ai'],
    photos: [
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=900&q=80',
    ],
    prompt_responses: [
      { pool_id: 'a', question: 'A project you are proud of?', answer: 'Built a tiny peer notes sync tool for my wing.' },
      { pool_id: 'b', question: 'What keeps you going on hard weeks?', answer: 'One small win every night and chai with friends.' },
      { pool_id: 'd', question: 'Favorite IITB hour?', answer: 'Post-midnight around SAC when everything gets quiet.' },
    ],
    is_dummy: true,
  },
  {
    id: 'dummy-janki',
    name: 'Janki',
    year: 'Y3',
    department: 'Electrical Engineering',
    programme: 'BTech',
    hostel: 'Hostel 10',
    field_activity_type: 'NSS',
    field_activity_sub: 'Teaching',
    clubs: ['Literary Arts Club', 'Debating Society'],
    interests: ['writing', 'public speaking', 'policy'],
    photos: [
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=900&q=80',
    ],
    prompt_responses: [
      { pool_id: 'a', question: 'Most underrated campus spot?', answer: 'The long corridor near the old lecture halls.' },
      { pool_id: 'c', question: 'What energizes you instantly?', answer: 'A sharp argument and a better counter-argument.' },
      { pool_id: 'e', question: 'A weekend ritual?', answer: 'Sunset walk, then finishing pending reads.' },
    ],
    is_dummy: true,
  },
  {
    id: 'dummy-vihaan',
    name: 'Vihaan',
    year: 'Y4',
    department: 'Mechanical Engineering',
    programme: 'Dual Degree',
    hostel: 'Hostel 3',
    field_activity_type: 'NSO',
    field_activity_sub: 'Athletics',
    clubs: ['IITB Racing', 'Tinkerers Lab'],
    interests: ['hardware', 'automotive', 'fitness'],
    photos: [
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1521119989659-a83eee488004?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1504257432389-52343af06ae3?auto=format&fit=crop&w=900&q=80',
    ],
    prompt_responses: [
      { pool_id: 'a', question: 'Something you can talk about for hours?', answer: 'Why things fail and how to build them better.' },
      { pool_id: 'b', question: 'Your definition of momentum?', answer: 'Showing up daily, even when it is boring.' },
      { pool_id: 'd', question: 'Most IITB thing ever?', answer: 'Doing hard things with almost no sleep.' },
    ],
    is_dummy: true,
  },
  {
    id: 'dummy-kriti',
    name: 'Kriti',
    year: 'Y2',
    department: 'Engineering Physics',
    programme: 'BS',
    hostel: 'Hostel 15',
    field_activity_type: 'Institute',
    field_activity_sub: 'Quiz Team',
    clubs: ['Quiz Club', 'Astronomy Club'],
    interests: ['physics', 'chess', 'research'],
    photos: [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80',
    ],
    prompt_responses: [
      { pool_id: 'a', question: 'A question you keep returning to?', answer: 'What is elegant enough to be true?' },
      { pool_id: 'c', question: 'How do friends describe you?', answer: 'Calm in voice, chaotic in tabs.' },
      { pool_id: 'e', question: 'Best break from work?', answer: 'Short chess blitz and black coffee.' },
    ],
    is_dummy: true,
  },
  {
    id: 'dummy-aryan',
    name: 'Aryan',
    year: 'Y1',
    department: 'Economics',
    programme: 'BS',
    hostel: 'Hostel 5',
    field_activity_type: 'NCC',
    field_activity_sub: 'Drill',
    clubs: ['Music Club', 'Dramatics Society'],
    interests: ['economics', 'music', 'running'],
    photos: [
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1547425260-76bcadfb4f2c?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=900&q=80',
    ],
    prompt_responses: [
      { pool_id: 'b', question: 'What does a good day look like?', answer: 'Classes done, one deep conversation, one run.' },
      { pool_id: 'd', question: 'Most random IITB memory?', answer: 'A 2am maggi queue becoming a life discussion.' },
      { pool_id: 'e', question: 'What are you learning outside class?', answer: 'How to simplify things without losing meaning.' },
    ],
    is_dummy: true,
  },
]

const DISCOVER_LOADING_COPY = 'Scanning the campus for signals…'
const DISCOVER_DEFAULT_EYEBROW = 'Discover Status'
const DISCOVER_DEFAULT_TITLE = 'The field is quiet right now.'
const DISCOVER_DEFAULT_BODY = 'Fresh signals appear as new people join. Check back after the next drop.'
const DISCOVER_FILTERED_TITLE = 'No signals match that filter.'
const DISCOVER_FILTERED_BODY = 'Try a wider net — or wait for new people to join.'
const DISCOVER_FILTERED_CTA = 'Clear filters →'
const DISCOVER_FROZEN_EYEBROW = 'Weekend Freeze'
const DISCOVER_FROZEN_TITLE = 'The drop is coming.'
const DISCOVER_FROZEN_BODY = 'No spotlights right now — but your likes from this week are already in the queue. Friday night, the field responds.'
const DISCOVER_LIKE_FAIL_A = "That signal didn't reach the field. Tap again to resend."
const DISCOVER_LIKE_FAIL_B = "Couldn't connect to the study pool. Try once more."

function seededValue(seed: string, min: number, max: number): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const n = (h >>> 0) / 4294967295
  return min + (max - min) * n
}

function inferNebula(profile: Profile): string {
  const joined = [...(profile.clubs ?? []), ...(profile.interests ?? [])].join(' ').toLowerCase()
  if (joined.match(/code|robot|tech|web|electronic|racing|rakshak|endeavour/)) return 'technical'
  if (joined.match(/dance|theatre|photo|arts|vaani|film|literary|fine/)) return 'arts'
  if (joined.match(/music|quiz|debate|shunya|frequency|culture/)) return 'frequency'
  return 'social'
}

function deriveSignalClass(responses: PromptResponse[] | null | undefined): string {
  if (!responses || responses.length === 0) return 'Nova-class Signal'
  const pools = [...new Set(responses.map((r) => (r.pool_id || '').toLowerCase()).filter(Boolean))].sort()
  const key = pools.join(',')
  return CLASS_MAP[key] ?? 'Nova-class Signal'
}

function deriveConstellationName(profile: Profile): string {
  const labels = ['The Midnight Architect', 'The Quiet Cartographer', 'The 3am Philosopher', 'The Solar Wanderer', 'The Parallel Builder', 'The Signal Interceptor', 'The Hidden Variable', 'The Dark Matter Theorist']
  return labels[Math.floor(seededValue(profile.id, 0, labels.length - 0.001))]
}

function buildGalaxyParticles(baseR: number, arms: number, seed: string): GalaxyParticle[] {
  const pts: GalaxyParticle[] = []
  const total = 22 + Math.floor(seededValue(`${seed}:total`, 0, 18))
  for (let i = 0; i < total; i += 1) {
    const arm = i % arms
    const t = (i / total) * Math.PI * 2
    const armAngle = (arm / arms) * Math.PI * 2
    const r = 4 + (i / total) * baseR * (0.7 + seededValue(`${seed}:r:${i}`, 0, 0.6))
    const spread = (seededValue(`${seed}:s:${i}`, 0, 1) - 0.5) * 0.8
    const angle = armAngle + t * 0.7 + spread
    pts.push({
      lx: Math.cos(angle) * r,
      ly: Math.sin(angle) * r,
      size: 0.4 + seededValue(`${seed}:sz:${i}`, 0, 1.4),
      opacity: 0.45 + seededValue(`${seed}:op:${i}`, 0, 0.55),
      twinkle: seededValue(`${seed}:tw:${i}`, 0, Math.PI * 2),
      twinkleSpeed: 0.02 + seededValue(`${seed}:tws:${i}`, 0, 0.03),
    })
  }
  for (let i = 0; i < 6; i += 1) {
    const r = seededValue(`${seed}:core:r:${i}`, 0, 5)
    const a = seededValue(`${seed}:core:a:${i}`, 0, Math.PI * 2)
    pts.push({ lx: Math.cos(a) * r, ly: Math.sin(a) * r, size: 1 + seededValue(`${seed}:core:sz:${i}`, 0, 2), opacity: 0.6 + seededValue(`${seed}:core:op:${i}`, 0, 0.4), twinkle: 0, twinkleSpeed: 0.01, core: true })
  }
  return pts
}

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '')
  const n = parseInt(clean, 16)
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`
}

function interestOverlap(a: string[] | null | undefined, b: string[] | null | undefined): number {
  const aa = new Set((a || []).map((item) => item.toLowerCase().trim()))
  const bb = (b || []).map((item) => item.toLowerCase().trim()).filter(Boolean)
  if (aa.size === 0 || bb.length === 0) return 0
  let shared = 0
  for (const item of bb) if (aa.has(item)) shared += 1
  return shared
}

export default function DiscoverPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  const [userId, setUserId] = useState('')
  const [loading, setLoading] = useState(true)
  const [activePool, setActivePool] = useState<MatchPool>('A')
  const [poolReady, setPoolReady] = useState(false)
  const [notice, setNotice] = useState('')
  const [toast, setToast] = useState<{ msg: string; type: '' | 'gold' | 'rose' | 'lavender' }>({ msg: '', type: '' })
  const [dropState, setDropState] = useState<DropState>({ is_frozen: false, freeze_until: null, next_drop_at: null, weekend_key: null })

  const [profiles, setProfiles] = useState<Profile[]>([])
  const [spotlightProfiles, setSpotlightProfiles] = useState<Profile[]>([])

  const [profileOpen, setProfileOpen] = useState(false)
  const [currentProfileIndex, setCurrentProfileIndex] = useState<number | null>(null)
  const [profileTab, setProfileTab] = useState<'transmissions' | 'photos' | 'info'>('transmissions')

  const [matchOpen, setMatchOpen] = useState(false)
  const [matchProfile, setMatchProfile] = useState<Profile | null>(null)
  const [myInitial, setMyInitial] = useState('S')
  const [activeCount, setActiveCount] = useState('—')

  const fieldCanvasRef = useRef<HTMLCanvasElement>(null)
  const constCanvasRef = useRef<HTMLCanvasElement>(null)

  const panRef = useRef({ x: 0, y: 0 })
  const dragRef = useRef({ active: false, moved: false, startX: 0, startY: 0, panX: 0, panY: 0 })
  const touchRef = useRef({ startX: 0, startY: 0, panX: 0, panY: 0, moved: false, active: false })
  const activeGalaxyRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)
  const constRafRef = useRef<number | null>(null)

  const feedProfiles = dropState.is_frozen ? spotlightProfiles : profiles
  const hasActiveFilters = useMemo(() => {
    const keys = ['search', 'department', 'dept', 'programme', 'hostel']
    return keys.some((key) => {
      const value = searchParams.get(key)
      return Boolean(value && value.trim().length > 0)
    })
  }, [searchParams])
  const isFrozenNoSpotlights = !loading && dropState.is_frozen && spotlightProfiles.length === 0
  const isFilteredQueueExhausted = !loading && !dropState.is_frozen && feedProfiles.length === 0 && hasActiveFilters
  const isDefaultQueueExhausted = !loading && !dropState.is_frozen && feedProfiles.length === 0 && !hasActiveFilters
  const showDiscoverEmpty = isFrozenNoSpotlights || isFilteredQueueExhausted || isDefaultQueueExhausted

  const galaxies = useMemo<GalaxyProfile[]>(() => {
    if (feedProfiles.length === 0) return []
    return feedProfiles.map((profile, i) => {
      const compat = 0.12 + (i / Math.max(feedProfiles.length, 1)) * 0.25
      const angle = (Math.PI * 2 / Math.max(feedProfiles.length, 1)) * i + (seededValue(`${profile.id}:a`, 0, 1) - 0.5) * 0.4
      const dist = compat * FIELD_SIZE * 0.4
      const baseRadius = 22 + Math.floor(seededValue(`${profile.id}:br`, 0, 14))
      const arms = 2 + Math.floor(seededValue(`${profile.id}:arm`, 0, 2))
      const nebula = inferNebula(profile)
      return {
        index: i,
        profile,
        vx: Math.cos(angle) * dist + (seededValue(`${profile.id}:x`, -30, 30)),
        vy: Math.sin(angle) * dist + (seededValue(`${profile.id}:y`, -30, 30)),
        numStars: 18 + Math.floor(seededValue(`${profile.id}:ns`, 0, 16)),
        rotation: seededValue(`${profile.id}:rot`, 0, Math.PI * 2),
        rotSpeed: seededValue(`${profile.id}:rs`, -0.0002, 0.0002),
        baseRadius,
        arms,
        pulse: seededValue(`${profile.id}:p`, 0, Math.PI * 2),
        pulseSpeed: 0.008 + seededValue(`${profile.id}:ps`, 0, 0.006),
        particles: buildGalaxyParticles(baseRadius, arms, profile.id),
        col: POOL_COLS[nebula] || '#7ab8c8',
      }
    })
  }, [feedProfiles])

  const ambientStars = useMemo<AmbientStar[]>(() => (
    Array.from({ length: 280 }).map((_, i) => ({
      x: seededValue(`amb:x:${i}`, -FIELD_SIZE * 0.7, FIELD_SIZE * 0.7),
      y: seededValue(`amb:y:${i}`, -FIELD_SIZE * 0.7, FIELD_SIZE * 0.7),
      r: seededValue(`amb:r:${i}`, 0.3, 1.4),
      op: seededValue(`amb:op:${i}`, 0.08, 0.45),
      col: ['rgba(244,240,232,', 'rgba(232,201,106,', 'rgba(168,159,212,', 'rgba(122,184,200,'][Math.floor(seededValue(`amb:c:${i}`, 0, 4))],
      tw: seededValue(`amb:tw:${i}`, 0, Math.PI * 2),
      tws: seededValue(`amb:tws:${i}`, 0.005, 0.013),
    }))
  ), [])

  const currentProfile = currentProfileIndex !== null ? feedProfiles[currentProfileIndex] ?? null : null

  useEffect(() => {
    const saved = window.localStorage.getItem('connexa_active_pool')
    const initialPool: MatchPool = saved === 'A' || saved === 'B' ? saved : 'A'

    if (initialPool === 'B') {
      router.replace('/discover-b')
      return
    }

    setActivePool('A')
    setPoolReady(true)

    const onPoolChange = (event: Event) => {
      const detail = (event as CustomEvent<'A' | 'B'>).detail
      if (detail === 'B') {
        router.replace('/discover-b')
        return
      }
      if (detail === 'A') {
        setActivePool('A')
        setPoolReady(true)
      }
    }

    window.addEventListener('connexa:pool-change', onPoolChange as EventListener)
    return () => window.removeEventListener('connexa:pool-change', onPoolChange as EventListener)
  }, [router])

  useEffect(() => {
    if (!poolReady || activePool !== 'A') return
    void loadProfiles()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePool, poolReady])

  useEffect(() => {
    if (!notice) return
    const t = window.setTimeout(() => setNotice(''), 2800)
    return () => clearTimeout(t)
  }, [notice])

  useEffect(() => {
    if (!toast.msg) return
    const t = window.setTimeout(() => setToast({ msg: '', type: '' }), 3000)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    const tick = () => setActiveCount(`${Math.floor(Date.now() / 30000) % 4 + 6} online`)
    tick()
    const t = window.setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const canvas = fieldCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let W = 0
    let H = 0
    let cx = 0
    let cy = 0

    const resize = () => {
      W = canvas.width = window.innerWidth
      H = canvas.height = window.innerHeight
      cx = W / 2
      cy = H / 2
    }

    const hitTestGalaxy = (sx: number, sy: number): number => {
      const tx = cx - panRef.current.x
      const ty = cy - panRef.current.y
      for (let i = 0; i < galaxies.length; i += 1) {
        const g = galaxies[i]
        const gsx = tx + g.vx
        const gsy = ty + g.vy
        const dist = Math.sqrt((sx - gsx) ** 2 + (sy - gsy) ** 2)
        if (dist < g.baseRadius * 2.2 + 16) return i
      }
      return -1
    }

    const drawOrigin = (ts: number) => {
      const pulse = Math.sin(ts * 0.002) * 0.3 + 0.7
      ctx.beginPath(); ctx.arc(cx, cy, 16 + pulse * 4, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(232,201,106,${0.35 * pulse})`; ctx.lineWidth = 1; ctx.stroke()
      ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(232,201,106,0.65)'; ctx.lineWidth = 0.8; ctx.stroke()
      const og = ctx.createRadialGradient(cx, cy, 0, cx, cy, 10)
      og.addColorStop(0, `rgba(232,201,106,${0.5 * pulse})`)
      og.addColorStop(1, 'transparent')
      ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fillStyle = og; ctx.fill()
      ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,240,160,0.95)'; ctx.fill()
      ctx.font = "300 8px 'DM Mono',monospace"
      ctx.fillStyle = 'rgba(232,201,106,0.75)'
      ctx.textAlign = 'center'
      ctx.fillText('YOU', cx, cy + 22)
    }

    const drawGalaxy = (g: GalaxyProfile, sx: number, sy: number) => {
      const rgb = hexToRgb(g.col)
      const hover = activeGalaxyRef.current === g.index
      const pulseMul = 0.75 + Math.sin(g.pulse) * 0.25

      ctx.save()
      ctx.translate(sx, sy)
      ctx.rotate(g.rotation)

      const hr = g.baseRadius * 2.8 * (hover ? 1.3 : 1)
      const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, hr)
      hg.addColorStop(0, `rgba(${rgb},${0.38 * pulseMul * (hover ? 1.4 : 1)})`)
      hg.addColorStop(0.5, `rgba(${rgb},${0.14 * pulseMul})`)
      hg.addColorStop(1, 'transparent')
      ctx.beginPath(); ctx.arc(0, 0, hr, 0, Math.PI * 2); ctx.fillStyle = hg; ctx.fill()

      g.particles.forEach((p) => {
        p.twinkle += p.twinkleSpeed
        const al = p.opacity * (0.60 + Math.sin(p.twinkle) * 0.40) * (hover ? 1.25 : 1)
        ctx.beginPath(); ctx.arc(p.lx, p.ly, p.size * (hover ? 1.2 : 1), 0, Math.PI * 2)
        ctx.fillStyle = p.core ? `rgba(255,248,220,${al})` : `rgba(${rgb},${al})`
        ctx.fill()
        if (p.core && p.size > 1.5) {
          ctx.beginPath()
          ctx.arc(p.lx, p.ly, p.size * 2.5, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(${rgb},${al * 0.35})`
          ctx.fill()
        }
      })

      ctx.restore()

      const nm = g.profile.name || 'Unnamed'
      ctx.font = `400 ${hover ? 13 : 11}px 'DM Sans',sans-serif`
      ctx.fillStyle = `rgba(${rgb},${hover ? 0.95 : 0.72})`
      ctx.textAlign = 'center'
      ctx.fillText(nm, sx, sy + g.baseRadius + 14)

      if (hover) {
        ctx.font = "300 8px 'DM Mono',monospace"
        ctx.fillStyle = `rgba(${rgb},0.72)`
        ctx.fillText(deriveSignalClass(g.profile.prompt_responses), sx, sy + g.baseRadius + 26)
      }
    }

    const loop = (ts: number) => {
      rafRef.current = requestAnimationFrame(loop)
      ctx.clearRect(0, 0, W, H)

      const tx = cx - panRef.current.x
      const ty = cy - panRef.current.y

      ambientStars.forEach((s) => {
        s.tw += s.tws
        const al = s.op * (0.6 + Math.sin(s.tw) * 0.4)
        const sx = tx + s.x
        const sy = ty + s.y
        if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) return
        ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, Math.PI * 2)
        ctx.fillStyle = `${s.col}${al})`
        ctx.fill()
      })

      ctx.save(); ctx.globalAlpha = 0.045; ctx.strokeStyle = 'rgba(232,201,106,1)'; ctx.lineWidth = 0.5
      for (let g = -2; g <= 2; g += 1) {
        const gx = tx + g * FIELD_SIZE / 4
        ctx.beginPath(); ctx.moveTo(gx, -10); ctx.lineTo(gx, H + 10); ctx.stroke()
        const gy = ty + g * FIELD_SIZE / 4
        ctx.beginPath(); ctx.moveTo(-10, gy); ctx.lineTo(W + 10, gy); ctx.stroke()
      }
      ctx.restore()

      drawOrigin(ts)

      ;[0.12, 0.22, 0.35].forEach((r, i) => {
        const rPx = r * FIELD_SIZE * 0.4
        ctx.beginPath(); ctx.arc(cx, cy, rPx, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(232,201,106,${0.06 - i * 0.012})`
        ctx.lineWidth = 0.6
        ctx.setLineDash([3, 8])
        ctx.stroke()
        ctx.setLineDash([])
      })

      galaxies.forEach((g) => {
        g.rotation += g.rotSpeed
        g.pulse += g.pulseSpeed
        const sx = tx + g.vx
        const sy = ty + g.vy
        if (sx < -120 || sx > W + 120 || sy < -120 || sy > H + 120) return
        drawGalaxy(g, sx, sy)
      })
    }

    const onMouseDown = (e: MouseEvent) => {
      dragRef.current = { active: true, moved: false, startX: e.clientX, startY: e.clientY, panX: panRef.current.x, panY: panRef.current.y }
    }

    const onMouseMove = (e: MouseEvent) => {
      if (!dragRef.current.active) {
        const h = hitTestGalaxy(e.clientX, e.clientY)
        activeGalaxyRef.current = h >= 0 ? h : null
        canvas.style.cursor = h >= 0 ? 'pointer' : 'grab'
        return
      }
      const dx = e.clientX - dragRef.current.startX
      const dy = e.clientY - dragRef.current.startY
      if (Math.abs(dx) + Math.abs(dy) > 4) dragRef.current.moved = true
      panRef.current.x = dragRef.current.panX - dx
      panRef.current.y = dragRef.current.panY - dy
    }

    const onMouseUp = (e: MouseEvent) => {
      if (!dragRef.current.active) return
      const moved = dragRef.current.moved
      dragRef.current.active = false
      if (!moved) {
        const h = hitTestGalaxy(e.clientX, e.clientY)
        if (h >= 0) openProfile(h)
      }
    }

    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0]
      touchRef.current = { startX: t.clientX, startY: t.clientY, panX: panRef.current.x, panY: panRef.current.y, moved: false, active: true }
    }

    const onTouchMove = (e: TouchEvent) => {
      if (!touchRef.current.active) return
      const t = e.touches[0]
      const dx = t.clientX - touchRef.current.startX
      const dy = t.clientY - touchRef.current.startY
      if (Math.abs(dx) + Math.abs(dy) > 4) touchRef.current.moved = true
      panRef.current.x = touchRef.current.panX - dx
      panRef.current.y = touchRef.current.panY - dy
    }

    const onTouchEnd = (e: TouchEvent) => {
      if (!touchRef.current.active) return
      const moved = touchRef.current.moved
      touchRef.current.active = false
      if (!moved) {
        const t = e.changedTouches[0]
        const h = hitTestGalaxy(t.clientX, t.clientY)
        if (h >= 0) openProfile(h)
      }
    }

    resize()
    window.addEventListener('resize', resize)
    canvas.addEventListener('mousedown', onMouseDown)
    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)
    canvas.addEventListener('touchstart', onTouchStart, { passive: true })
    canvas.addEventListener('touchmove', onTouchMove, { passive: true })
    canvas.addEventListener('touchend', onTouchEnd)

    rafRef.current = requestAnimationFrame(loop)

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseup', onMouseUp)
      canvas.removeEventListener('touchstart', onTouchStart)
      canvas.removeEventListener('touchmove', onTouchMove)
      canvas.removeEventListener('touchend', onTouchEnd)
    }
  }, [galaxies])

  useEffect(() => {
    if (!profileOpen || !currentProfile) return

    const cc = constCanvasRef.current
    if (!cc) return
    const cctx = cc.getContext('2d')
    if (!cctx) return

    const parent = cc.parentElement
    if (!parent) return

    cc.width = parent.clientWidth
    cc.height = parent.clientHeight

    const W = cc.width
    const H = cc.height
    const cx = W / 2
    const cy = H / 2
    const txCount = (currentProfile.prompt_responses?.length || 0) + 2

    const nodes = Array.from({ length: txCount }).map((_, i) => {
      const angle = -Math.PI / 2 + (Math.PI * 2 / txCount) * i
      const r = Math.min(W, H) * 0.28 * (0.7 + seededValue(`${currentProfile.id}:const:${i}`, 0, 0.4))
      const tx = currentProfile.prompt_responses?.[i]
      let col = '#e8c96a'
      if (tx?.pool_id === 'a') col = '#a89fd4'
      if (tx?.pool_id === 'b') col = '#e09030'
      if (tx?.pool_id === 'c') col = '#c87878'
      if (tx?.pool_id === 'd') col = '#7ab8c8'
      if (tx?.pool_id === 'e') col = '#8ab87a'
      return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r, col, born: i * 180, maxR: i === 0 ? 7 : 5, pulse: seededValue(`${currentProfile.id}:cp:${i}`, 0, Math.PI * 2) }
    })

    const ambient = Array.from({ length: 80 }).map((_, i) => ({
      x: seededValue(`${currentProfile.id}:a:${i}:x`, 0, W),
      y: seededValue(`${currentProfile.id}:a:${i}:y`, 0, H),
      r: seededValue(`${currentProfile.id}:a:${i}:r`, 0.1, 0.7),
      op: seededValue(`${currentProfile.id}:a:${i}:o`, 0.03, 0.21),
    }))

    let start: number | null = null
    const frame = (ts: number) => {
      constRafRef.current = requestAnimationFrame(frame)
      if (!start) start = ts
      const elapsed = ts - start
      cctx.clearRect(0, 0, W, H)

      cctx.fillStyle = 'rgba(9,8,12,0.4)'
      cctx.fillRect(0, 0, W, H)

      ambient.forEach((s) => {
        cctx.beginPath(); cctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        cctx.fillStyle = `rgba(244,240,232,${s.op})`
        cctx.fill()
      })

      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i]
        const b = nodes[(i + 1) % nodes.length]
        const prog = Math.min(1, Math.max(0, (elapsed - a.born - 100) / 500))
        if (prog <= 0) continue
        const rgb1 = hexToRgb(a.col)
        const rgb2 = hexToRgb(b.col)
        const ex = a.x + (b.x - a.x) * prog
        const ey = a.y + (b.y - a.y) * prog
        const lg = cctx.createLinearGradient(a.x, a.y, b.x, b.y)
        lg.addColorStop(0, `rgba(${rgb1},${prog * 0.45})`)
        lg.addColorStop(1, `rgba(${rgb2},${prog * 0.45})`)
        cctx.beginPath(); cctx.moveTo(a.x, a.y); cctx.lineTo(ex, ey)
        cctx.strokeStyle = lg; cctx.lineWidth = 0.7; cctx.setLineDash([3, 5]); cctx.stroke(); cctx.setLineDash([])
        if (prog < 1) {
          cctx.beginPath()
          cctx.arc(ex, ey, 2.5, 0, Math.PI * 2)
          cctx.fillStyle = `rgba(${rgb1},0.9)`
          cctx.fill()
        }
      }

      nodes.forEach((n) => {
        n.pulse += 0.025
        const age = elapsed - n.born
        if (age < 0) return
        const alpha = Math.min(1, age / 380)
        const r = Math.min(n.maxR, age / 55)
        const rgb = hexToRgb(n.col)
        const g = cctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.maxR * 5)
        g.addColorStop(0, `rgba(${rgb},${alpha * 0.28})`)
        g.addColorStop(1, 'transparent')
        cctx.beginPath(); cctx.arc(n.x, n.y, n.maxR * 5, 0, Math.PI * 2); cctx.fillStyle = g; cctx.fill()
        const pr = Math.sin(n.pulse) * 0.5 + 0.5
        cctx.beginPath()
        cctx.arc(n.x, n.y, n.maxR + 2 + pr * 5, 0, Math.PI * 2)
        cctx.strokeStyle = `rgba(${rgb},${alpha * 0.2 * pr})`
        cctx.lineWidth = 0.7
        cctx.stroke()
        cctx.beginPath(); cctx.arc(n.x, n.y, r, 0, Math.PI * 2); cctx.fillStyle = `rgba(${rgb},${alpha * 0.95})`; cctx.fill()
        cctx.beginPath()
        cctx.arc(n.x - r * 0.3, n.y - r * 0.3, r * 0.35, 0, Math.PI * 2)
        cctx.fillStyle = `rgba(255,255,255,${alpha * 0.4})`
        cctx.fill()
      })

      const op = 0.6 + Math.sin(elapsed * 0.003) * 0.4
      cctx.beginPath(); cctx.arc(cx, cy, 4, 0, Math.PI * 2); cctx.fillStyle = `rgba(232,201,106,${op * 0.5})`; cctx.fill()
      cctx.beginPath(); cctx.arc(cx, cy, 1.5, 0, Math.PI * 2); cctx.fillStyle = 'rgba(255,248,200,0.9)'; cctx.fill()
    }

    constRafRef.current = requestAnimationFrame(frame)

    return () => {
      if (constRafRef.current) cancelAnimationFrame(constRafRef.current)
    }
  }, [profileOpen, currentProfile])

  async function loadProfiles() {
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      router.replace('/login')
      return
    }
    setUserId(user.id)
    setMyInitial(((user.user_metadata?.name as string | undefined)?.trim()?.[0] || user.email?.[0] || 'S').toUpperCase())

    const primaryMyProfileQuery = await supabase
      .from('profiles')
      .select('corridor_prefs, interests, pool_onboarding, onboarding_completed, looking_for')
      .eq('id', user.id)
      .maybeSingle()

    let myProfile = primaryMyProfileQuery.data
    if (isPoolSchemaMissingError(primaryMyProfileQuery.error)) {
      const fallbackMyProfileQuery = await supabase
        .from('profiles')
        .select('corridor_prefs, interests, onboarding_completed, looking_for')
        .eq('id', user.id)
        .maybeSingle()
      myProfile = fallbackMyProfileQuery.data
    }

    const myProfileData = (myProfile as {
      corridor_prefs?: Record<string, unknown> | null
      interests?: string[] | null
      pool_onboarding?: unknown
      onboarding_completed?: boolean | null
      looking_for?: string | null
    } | null) || null

    if (!isPoolComplete(myProfileData?.pool_onboarding, 'A', myProfileData?.onboarding_completed, myProfileData?.looking_for)) {
      setLoading(false)
      router.replace(onboardingEntryForPool('A', true))
      return
    }

    const { data: dropData } = await supabase.rpc('run_due_match_drops')
    const nextState: DropState = {
      is_frozen: Boolean((dropData as { is_frozen?: boolean } | null)?.is_frozen),
      freeze_until: (dropData as { freeze_until?: string } | null)?.freeze_until || null,
      next_drop_at: (dropData as { next_drop_at?: string } | null)?.next_drop_at || null,
      weekend_key: (dropData as { weekend_key?: string } | null)?.weekend_key || null,
    }
    setDropState(nextState)

    if (nextState.is_frozen) {
      setNotice('')
      const { data: suggestions } = await supabase
        .from('compatibility_suggestions')
        .select('suggested_user_id, score, weekend_key')
        .eq('user_id', user.id)
        .eq('weekend_key', nextState.weekend_key || '')
        .order('score', { ascending: false })
        .limit(12)

      if (!suggestions || suggestions.length === 0) {
        setSpotlightProfiles([])
        setProfiles([])
        setLoading(false)
        return
      }

      const orderedIds = suggestions.map((item: { suggested_user_id: string }) => item.suggested_user_id)
      const scoreById = new Map(suggestions.map((item: { suggested_user_id: string; score: number }) => [item.suggested_user_id, item.score]))

      const { data: candidateProfiles } = await supabase
        .from('profiles')
        .select('*')
        .in('id', orderedIds)

      const profileById = new Map((candidateProfiles || []).map((p: Profile) => [p.id, p]))
      const merged: Profile[] = orderedIds
        .map((id: string) => {
          const profile = profileById.get(id)
          if (!profile) return null
          return { ...profile, score: scoreById.get(id) || 0 }
        })
        .filter((p: Profile | null): p is Profile => p !== null)

      setSpotlightProfiles(merged)
      setProfiles([])
      setLoading(false)
      return
    }

    setSpotlightProfiles([])
    const [{ data: likes }, { data: blocks }] = await Promise.all([
      supabase.from('likes').select('to_user').eq('from_user', user.id),
      supabase.from('blocks').select('blocked_id').eq('blocker_id', user.id),
    ])

    const seen = [
      ...(likes?.map((l: { to_user: string }) => l.to_user) || []),
      ...(blocks?.map((b: { blocked_id: string }) => b.blocked_id) || []),
      user.id,
    ]

    let query = supabase
      .from('profiles')
      .select('*')
      .eq('is_visible', true)
      .eq('is_discoverable', true)
      .eq('onboarding_completed', true)
      .not('name', 'is', null)
      .not('id', 'eq', user.id)

    const otherSeen = seen.filter((id: string) => id !== user.id)
    if (otherSeen.length > 0) query = query.not('id', 'in', `(${otherSeen.join(',')})`)

    const { data } = await query
    const fetchedProfiles = (data as Profile[]) || []

    const candidateProfiles = fetchedProfiles.length > 0
      ? fetchedProfiles
      : process.env.NODE_ENV === 'development'
      ? DUMMY_DISCOVER_PROFILES
      : []

    const { data: reliabilityRows } = await supabase
      .from('study_reliability')
      .select('user_id, score')
      .in('user_id', candidateProfiles.map((profile) => profile.id))

    const reliabilityById = new Map<string, number>(
      ((reliabilityRows || []) as Array<{ user_id: string; score: unknown }>).map((row) => [
        row.user_id,
        Number(row.score) || 0,
      ]),
    )

    const merged = candidateProfiles.map((profile) => ({
      ...profile,
      reliability_score: reliabilityById.get(profile.id) ?? null,
    }))

    if (activePool === 'B') {
      merged.sort((a, b) => {
        const aAlign = corridorAlignmentScore(myProfileData?.corridor_prefs, a.corridor_prefs, a.reliability_score)
        const bAlign = corridorAlignmentScore(myProfileData?.corridor_prefs, b.corridor_prefs, b.reliability_score)

        if (aAlign !== bAlign) return bAlign - aAlign

        const aOverlap = interestOverlap(myProfileData?.interests, a.interests)
        const bOverlap = interestOverlap(myProfileData?.interests, b.interests)
        if (aOverlap !== bOverlap) return bOverlap - aOverlap

        return 0
      })
    }

    setProfiles(merged)
    setLoading(false)
  }

  function showToast(msg: string, type: '' | 'gold' | 'rose' | 'lavender' = '') {
    setToast({ msg, type })
  }

  function spawnRipple(x: number, y: number) {
    const el = document.createElement('div')
    el.className = 'pulseRipple'
    el.style.left = `${x - 30}px`
    el.style.top = `${y - 30}px`
    el.style.width = '60px'
    el.style.height = '60px'
    const root = document.querySelector('.discover-deep')
    root?.appendChild(el)
    window.setTimeout(() => el.remove(), 1300)
  }

  function openProfile(idx: number) {
    setCurrentProfileIndex(idx)
    setProfileTab('transmissions')
    setProfileOpen(true)
  }

  function closeProfile() {
    setProfileOpen(false)
    setCurrentProfileIndex(null)
  }

  function removeFromFeed(profileId: string) {
    if (dropState.is_frozen) {
      setSpotlightProfiles((prev) => prev.filter((p) => p.id !== profileId))
    } else {
      setProfiles((prev) => prev.filter((p) => p.id !== profileId))
    }
  }

  async function sendLike(profile: Profile, pool: MatchPool): Promise<boolean> {
    if (profile.is_dummy) {
      if (pool === 'A') showToast('Saved to Weekend Match Drop', 'lavender')
      else showToast('Pulse sent', 'gold')
      return false
    }
    if (!userId) return false
    const { error } = await supabase.from('likes').insert({ from_user: userId, to_user: profile.id, pool })
    if (error) {
      showToast(pool === 'A' ? DISCOVER_LIKE_FAIL_A : DISCOVER_LIKE_FAIL_B, 'rose')
      return false
    }

    if (pool === 'A') {
      showToast('Saved to Weekend Match Drop', 'lavender')
      return false
    }

    showToast('Pulse sent', 'gold')

    const { data: match } = await supabase
      .from('matches')
      .select('id')
      .eq('pool', 'B')
      .or(`and(user1.eq.${userId},user2.eq.${profile.id}),and(user1.eq.${profile.id},user2.eq.${userId})`)
      .maybeSingle()

    return Boolean(match)
  }

  async function handlePass() {
    if (!currentProfile) return
    showToast(`Passed on ${currentProfile.name || 'profile'}`)
    removeFromFeed(currentProfile.id)
    closeProfile()
  }

  async function handlePulse() {
    if (!currentProfile) return
    if (dropState.is_frozen) {
      showToast('Field is frozen for this cycle', 'rose')
      return
    }

    const btn = document.getElementById('actPulse')
    if (btn) {
      const r = btn.getBoundingClientRect()
      spawnRipple(r.left + r.width / 2, r.top + r.height / 2)
    }

    const matched = await sendLike(currentProfile, activePool)
    if (matched) {
      setMatchProfile(currentProfile)
      setMatchOpen(true)
    }

    removeFromFeed(currentProfile.id)
    closeProfile()
  }

  async function handleSuper() {
    if (!currentProfile) return
    if (dropState.is_frozen) {
      showToast('Weekend drop is processing now', 'rose')
      return
    }
    spawnRipple(window.innerWidth / 2, window.innerHeight / 2)
    await sendLike(currentProfile, 'A')
    removeFromFeed(currentProfile.id)
    closeProfile()
  }

  function clearDiscoverFilters() {
    router.replace('/discover')
  }

  const currentSignalClass = currentProfile ? deriveSignalClass(currentProfile.prompt_responses) : 'Nova-class Signal'
  const currentConstellationName = currentProfile ? deriveConstellationName(currentProfile) : 'The Midnight Architect'

  const currentTransmissions = (currentProfile?.prompt_responses || [])
    .map((tx) => {
      const poolId = (tx.pool_id || '').toLowerCase()
      const poolCol = poolId === 'a' ? '#a89fd4' : poolId === 'b' ? '#e09030' : poolId === 'c' ? '#c87878' : poolId === 'd' ? '#7ab8c8' : '#8ab87a'
      return {
        pool: (tx.pool_id || tx.pool_name || 'pool').toString().toUpperCase(),
        poolCol,
        q: tx.question || 'Transmission question',
        a: tx.answer || 'No transmission recorded yet.',
      }
    })

  const photoSlots = currentProfile?.photos?.filter((p: unknown): p is string => typeof p === 'string' && p.length > 0).slice(0, 3) || []
  const clubs = (currentProfile?.clubs?.length ? currentProfile.clubs : currentProfile?.interests) || []
  const fieldLabel = currentProfile?.field_activity_type
    ? `${currentProfile.field_activity_type.toUpperCase()}${currentProfile.field_activity_sub ? ` · ${currentProfile.field_activity_sub}` : ''}`
    : 'Not set'

  if (!poolReady) return null

  return (
    <div className={`discover-deep ${styles.scope}`}>
      <canvas ref={fieldCanvasRef} className="fieldCanvas" />

      <div className="topHud">
        <span className="hudLogo">connexa</span>
        <div className="hudSignal">
          <div className="hudDot" />
          <span className="hudSignalTxt">{dropState.is_frozen ? 'field frozen' : '24 signals nearby'}</span>
        </div>
      </div>

      <div className="fieldStats">
        <div className="fstat">field<span>deep · IIT Bombay</span></div>
        <div className="fstat">active<span>{activeCount}</span></div>
      </div>

      <div className="zoomHint">
        <div className="zoomHintTxt">tap any galaxy to explore</div>
      </div>

      {showDiscoverEmpty ? (
        <div className="discoverEmptyCard" role="status" aria-live="polite">
          <p className="discoverEmptyEyebrow">
            {isFrozenNoSpotlights ? DISCOVER_FROZEN_EYEBROW : DISCOVER_DEFAULT_EYEBROW}
          </p>
          <p className="discoverEmptyTitle">
            {isFrozenNoSpotlights
              ? DISCOVER_FROZEN_TITLE
              : isFilteredQueueExhausted
              ? DISCOVER_FILTERED_TITLE
              : DISCOVER_DEFAULT_TITLE}
          </p>
          <p className="discoverEmptyBody">
            {isFrozenNoSpotlights
              ? DISCOVER_FROZEN_BODY
              : isFilteredQueueExhausted
              ? DISCOVER_FILTERED_BODY
              : DISCOVER_DEFAULT_BODY}
          </p>
          {isFilteredQueueExhausted ? (
            <button type="button" className="discoverEmptyCta" onClick={clearDiscoverFilters}>
              {DISCOVER_FILTERED_CTA}
            </button>
          ) : null}
        </div>
      ) : null}

      {notice ? <div className={`toast show ${dropState.is_frozen ? 'rose' : ''}`}>{notice}</div> : null}

      <div className={`profileScreen ${profileOpen ? 'open' : ''}`}>
        <div className="profileTop">
          <canvas ref={constCanvasRef} className="constellationCanvas" />
          <div className="profileTopHud">
            <button className="profBack" onClick={closeProfile}><BackIcon size={12} /> Field</button>
            <span className="profSignalClass">{currentSignalClass}</span>
          </div>
          <div className="constOverlay">
            <div className="constClassLbl">signal constellation</div>
            <div className="constNameLbl">{currentConstellationName}</div>
          </div>
        </div>

        <div className="profileDivider"><div className="dividerHandle" /></div>

        <div className="profileBottom">
          <div className="profTabs">
            <div className={`profTab ${profileTab === 'transmissions' ? 'active' : ''}`} onClick={() => setProfileTab('transmissions')}>Transmissions</div>
            <div className={`profTab ${profileTab === 'photos' ? 'active' : ''}`} onClick={() => setProfileTab('photos')}>Photos</div>
            <div className={`profTab ${profileTab === 'info' ? 'active' : ''}`} onClick={() => setProfileTab('info')}>Signal Info</div>
          </div>

          <div className="profTabContent">
            <div className={`tabPane ${profileTab === 'transmissions' ? 'active' : ''}`}>
              {currentTransmissions.length > 0 ? currentTransmissions.map((tx, i) => (
                <div className="transmission" key={`${tx.q}-${i}`}>
                  <div className="txPool" style={{ color: tx.poolCol }}>{tx.pool}</div>
                  <div className="txQuestion">{tx.q}</div>
                  <div className="txAnswer">"{tx.a}"</div>
                </div>
              )) : <div className="txQuestion">No transmissions recorded yet.</div>}
            </div>

            <div className={`tabPane ${profileTab === 'photos' ? 'active' : ''}`}>
              <div className="photoGrid">
                <div className="photoSlot">
                  {photoSlots[0] ? <img src={photoSlots[0]} alt="Main profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div className="photoPlaceholder">{currentProfile?.name?.[0] || <AvatarOrbIcon size={20} />}</div>}
                </div>
                <div className="photoSlot">
                  {photoSlots[1] ? <img src={photoSlots[1]} alt="Profile 2" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div className="photoPlaceholder" style={{ fontSize: 28, opacity: 0.4 }}><AvatarOrbIcon size={18} /></div>}
                </div>
                <div className="photoSlot">
                  {photoSlots[2] ? <img src={photoSlots[2]} alt="Profile 3" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div className="photoPlaceholder" style={{ fontSize: 28, opacity: 0.4 }}><AvatarOrbIcon size={18} /></div>}
                </div>
              </div>
            </div>

            <div className={`tabPane ${profileTab === 'info' ? 'active' : ''}`}>
              <div className="infoNameRow">
                <span className="infoName">{currentProfile?.name || 'Unknown'}</span>
                <span className="infoAge">IITB</span>
              </div>
              <div className="infoHostel">{[currentProfile?.hostel, currentProfile?.programme || currentProfile?.department, currentProfile?.year].filter(Boolean).join(' · ') || 'IIT Bombay'}</div>

              <div className="infoSection">
                <div className="infoLabel">Nebula — Clubs</div>
                <div className="infoChips">
                  {clubs.length > 0 ? clubs.map((c, i) => <div key={`${c}-${i}`} className={`infoChip ${['colA', 'colB', 'colC', 'colD', 'colE'][i % 5]}`}>{c}</div>) : <div className="infoChip">No clubs listed</div>}
                </div>
              </div>

              <div className="infoSection">
                <div className="infoLabel">Field Activity</div>
                <div className="infoChips"><div className="infoChip colB">{fieldLabel}</div></div>
              </div>

              <div className="infoSection">
                <div className="infoLabel">Signal Class</div>
                <div className="infoChips"><div className="infoChip colA">{currentSignalClass}</div></div>
              </div>
            </div>
          </div>

          <div className="profileActions">
            <button className="actPass" onClick={handlePass}><CloseIcon size={14} /></button>
            <button className="actPulse" id="actPulse" onClick={handlePulse}><span>{activePool === 'A' ? 'Send to Pool A' : 'Send Pulse'}</span><PulseIcon size={14} active /></button>
            <button className="actSuper" onClick={handleSuper}><HotScoreIcon size={16} /></button>
          </div>
        </div>
      </div>

      <div className={`matchOverlay ${matchOpen ? 'show' : ''}`}>
        <div className="matchEyebrow">orbital resonance detected</div>
        <div className="matchTitle">You're in orbit.</div>
        <div className="matchSub">mutual signal · constellation linked</div>
        <div className="matchAvatars">
          <div className="matchAv">{myInitial}</div>
          <div className="matchLine" />
          <div className="matchAv">{(matchProfile?.name || 'A')[0]}</div>
        </div>
        <button className="matchCta" onClick={() => { setMatchOpen(false); closeProfile(); showToast('Opening conversation…', 'gold'); router.push('/chat') }}>Send First Transmission</button>
        <div className="matchDismiss" onClick={() => setMatchOpen(false)}>Return to field</div>
      </div>

      <div className={`toast ${toast.type} ${toast.msg ? 'show' : ''}`}>{toast.msg}</div>

      {loading && <div className="toast show">{DISCOVER_LOADING_COPY}</div>}
    </div>
  )
}
