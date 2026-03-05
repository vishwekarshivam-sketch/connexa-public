'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { createClient } from '@/lib/supabase/client'
import { AvatarOrbIcon, BackIcon, BlockIcon, ReportIcon, SearchIcon } from '@/components/icons'
import { MotionPage } from '@/components/animation/MotionPage'
import DiscoverSearchSheet from '@/components/discover/DiscoverSearchSheet'
import { DoorOpenIcon, FilterCorridorIcon, KnockIcon, LightSignalIcon, SortCorridorIcon, WalkPastIcon } from '@/components/icons/discover-b-icons'
import { corridorAlignmentScore } from '@/lib/study'
import { isEligibleForCrossPoolDiscover, isPoolComplete, isPoolSchemaMissingError, onboardingEntryForPool, resolvePoolForWrite } from '@/lib/pool-onboarding'
import { useSFX } from '@/lib/sfx/useSFX'
import ProfileSignalBars from './ProfileSignalBars'
import styles from './discover-corridor.module.css'

type Pool = 'A' | 'B'
type FilterMode = 'all' | 'dept' | 'interest' | 'buddies'
type SortMode = 'best' | 'recent' | 'new'

type PromptResponse = {
  pool_id?: string
  question?: string
  answer?: string
}

type Profile = {
  id: string
  name: string | null
  onboarding_completed?: boolean | null
  looking_for?: string | null
  pool_onboarding?: unknown
  dob?: string | null
  year?: string | null
  department?: string | null
  programme?: string | null
  hostel?: string | null
  interests?: string[] | null
  photos?: string[] | null
  prompt_responses?: PromptResponse[] | null
  corridor_prefs?: Record<string, unknown> | null
  reliability_score?: number | null
  created_at?: string | null
  updated_at?: string | null
  is_dummy?: boolean
}

type MyProfileData = {
  interests?: string[] | null
  corridor_prefs?: Record<string, unknown> | null
  department?: string | null
  pool_onboarding?: unknown
  onboarding_completed?: boolean | null
  looking_for?: string | null
}

type CorridorCard = {
  profile: Profile
  subjectsPct: number
  schedulePct: number
  sharedTags: string[]
  supportTags: string[]
  presenceLabel: string
  corridorScore: number
  activityTs: number
  createdTs: number
}

type ProfilePanelState = {
  card: CorridorCard
  source: 'discover' | 'search'
  matchLabel?: string
}

type ToastTone = '' | 'gold' | 'rose' | 'sage'

const SKIP_KEY = 'connexa_pool_b_discover_skips_v1'

const DUMMY_POOL_B_PROFILES: Profile[] = [
  {
    id: 'dummy-kavya',
    name: 'Kavya S.',
    year: 'Y1',
    department: 'Computer Science',
    programme: 'BTech',
    hostel: 'Hostel 10',
    interests: ['algorithms', 'ml', 'systems', 'maths'],
    photos: ['https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=1200&q=80'],
    prompt_responses: [{ pool_id: 'b', question: 'Best way to revise before quiz?', answer: 'Rapid whiteboard rounds with someone strict on timing.' }],
    is_dummy: true,
  },
  {
    id: 'dummy-raghav',
    name: 'Raghav M.',
    year: 'Y1',
    department: 'Electrical Engineering',
    programme: 'BTech',
    hostel: 'Hostel 7',
    interests: ['signals', 'circuits', 'control'],
    photos: ['https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1200&q=80'],
    prompt_responses: [{ pool_id: 'b', question: 'Preferred session format?', answer: '45-min sprints, 10-min recap, repeat.' }],
    is_dummy: true,
  },
  {
    id: 'dummy-mehul',
    name: 'Mehul A.',
    year: 'Y2',
    department: 'Mechanical Engineering',
    programme: 'Dual Degree',
    hostel: 'Hostel 4',
    interests: ['mechanics', 'cad', 'manufacturing', 'maths'],
    photos: ['https://images.unsplash.com/photo-1541534401786-2077eed87a74?auto=format&fit=crop&w=1200&q=80'],
    prompt_responses: [{ pool_id: 'b', question: 'When do you study best?', answer: 'Late evenings when corridor noise dies down.' }],
    is_dummy: true,
  },
]

const CORRIDOR_TITLES = [
  'The Quiet Collaborator',
  'The Corridor Constant',
  'The Late-Night Solver',
  'The Steady Study Signal',
  'The Wing-side Thinker',
]

const AVAILABILITY_WINDOWS = [
  'Most approachable after dinner hours',
  'Usually around for post-lecture resets',
  'Best reached in the late-night corridor lull',
  'Often active between quiz prep sprints',
]

function overlapCount(a: string[] | null | undefined, b: string[] | null | undefined): number {
  const aa = new Set((a || []).map((item) => item.toLowerCase().trim()))
  const bb = (b || []).map((item) => item.toLowerCase().trim()).filter(Boolean)
  if (aa.size === 0 || bb.length === 0) return 0
  let shared = 0
  for (const item of bb) if (aa.has(item)) shared += 1
  return shared
}

function pct(num: number, den: number): number {
  if (den <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((num / den) * 100)))
}

function seeded(seed: string): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

function fallbackPresence(profile: Profile): string {
  const updated = profile.updated_at || profile.created_at
  if (updated) {
    const deltaMin = Math.max(0, Math.floor((Date.now() - new Date(updated).getTime()) / 60000))
    if (deltaMin <= 15) return 'Now'
    if (deltaMin <= 90) return `${deltaMin}m ago`
    return 'Away'
  }

  const n = seeded(profile.id)
  if (n < 0.34) return 'Now'
  if (n < 0.67) return `${Math.max(5, Math.floor(n * 45))}m ago`
  return 'Away'
}

function readSkips(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = window.sessionStorage.getItem(SKIP_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return new Set()
    return new Set(parsed.filter((item): item is string => typeof item === 'string'))
  } catch {
    return new Set()
  }
}

function writeSkips(values: Set<string>) {
  if (typeof window === 'undefined') return
  window.sessionStorage.setItem(SKIP_KEY, JSON.stringify(Array.from(values)))
}

function buildCards(profiles: Profile[], mine: MyProfileData): CorridorCard[] {
  const myInterests = mine.interests || []

  return profiles.map((profile) => {
    const shared = overlapCount(myInterests, profile.interests)
    const maxInterests = Math.max(myInterests.length, profile.interests?.length || 0, 1)
    const subjectsPct = pct(shared, maxInterests)

    const corridorRaw = corridorAlignmentScore(mine.corridor_prefs, profile.corridor_prefs, profile.reliability_score)
    const schedulePct = Math.max(12, Math.min(100, Math.round(corridorRaw * 3.9)))

    const profileInterests = (profile.interests || []).map((tag) => tag.trim()).filter(Boolean)
    const sharedSet = new Set((myInterests || []).map((tag) => tag.toLowerCase().trim()))
    const sharedTags = profileInterests.filter((tag) => sharedSet.has(tag.toLowerCase())).slice(0, 3)
    const supportTags = profileInterests.filter((tag) => !sharedSet.has(tag.toLowerCase())).slice(0, 3)

    return {
      profile,
      subjectsPct,
      schedulePct,
      sharedTags,
      supportTags,
      presenceLabel: fallbackPresence(profile),
      corridorScore: corridorRaw,
      activityTs: profile.updated_at ? new Date(profile.updated_at).getTime() : 0,
      createdTs: profile.created_at ? new Date(profile.created_at).getTime() : 0,
    }
  })
}

function initialsFromName(name: string | null | undefined): string {
  const clean = (name || '').trim()
  if (!clean) return 'C'
  const parts = clean.split(/\s+/).filter(Boolean).slice(0, 2)
  return parts.map((part) => part[0]?.toUpperCase() || '').join('') || clean[0].toUpperCase()
}

function corridorTitleFor(profile: Profile): string {
  return CORRIDOR_TITLES[Math.floor(seeded(profile.id) * CORRIDOR_TITLES.length)] || CORRIDOR_TITLES[0]
}

function ageFromDob(dob: string | null | undefined): number | null {
  if (!dob) return null
  const birth = new Date(`${dob}T12:00:00`)
  if (Number.isNaN(birth.getTime())) return null
  const now = new Date()
  let age = now.getFullYear() - birth.getFullYear()
  const monthDelta = now.getMonth() - birth.getMonth()
  const beforeBirthday = monthDelta < 0 || (monthDelta === 0 && now.getDate() < birth.getDate())
  if (beforeBirthday) age -= 1
  return age >= 0 && age < 120 ? age : null
}

function displayNameWithAge(profile: Profile): string {
  const name = profile.name || 'Unknown'
  const age = ageFromDob(profile.dob)
  return age == null ? name : `${name} (${age})`
}

function availabilityHintFor(profile: Profile): string {
  return AVAILABILITY_WINDOWS[Math.floor(seeded(`${profile.id}-availability`) * AVAILABILITY_WINDOWS.length)] || AVAILABILITY_WINDOWS[0]
}

function formatSubjectLabel(value: string): string {
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function currentSubjectsFor(card: CorridorCard): string[] {
  const subjects = (card.profile.interests || []).map((item) => item.trim()).filter(Boolean).slice(0, 5)
  if (subjects.length > 0) return subjects.map(formatSubjectLabel)
  const fallback = [card.profile.department, 'Study Practice', 'Revision Block'].filter(Boolean) as string[]
  return fallback.slice(0, 5)
}

function doorwayReadFor(card: CorridorCard): string {
  const name = card.profile.name || 'This signal'
  const shared = card.sharedTags.length > 0 ? card.sharedTags.join(', ') : null
  if (shared) {
    return `${name} feels closest on ${shared}. The corridor fit is steady, with ${card.schedulePct}% rhythm alignment and a calm academic read.`
  }
  if (card.supportTags.length > 0) {
    return `${name} brings a useful adjacent signal through ${card.supportTags.join(', ')}. This reads more like a good corridor introduction than an instant study lock.`
  }
  return `${name} reads like a quiet corridor presence. The fit is still forming, but the schedule alignment gives enough reason to knock softly.`
}

function aboutSummaryPreviewFor(card: CorridorCard): string {
  const profile = card.profile
  const year = profile.year ? `${profile.year.toLowerCase()} ` : ''
  const dept = profile.department ? `${profile.department.toLowerCase()} ` : ''
  const programme = profile.programme ? `${profile.programme.toLowerCase()} ` : 'student '
  const focus = card.sharedTags[0] || card.supportTags[0] || 'late-night problem sets'
  const hostel = profile.hostel ? ` around ${profile.hostel}` : ''
  return `${year}${dept}${programme}with a steady signal for ${focus}. This summary block is reserved for the future AI read, and will eventually turn their prompts, study rhythm, and corridor presence into one calm introduction${hostel}.`
}

export default function DiscoverBPage() {
  const router = useRouter()
  const supabase = createClient()
  const sfx = useSFX()
  const rawPoolFlag = process.env.NEXT_PUBLIC_POOL_B_V2_ENABLED
  const poolV2Enabled = rawPoolFlag == null || rawPoolFlag.trim() === ''
    ? true
    : rawPoolFlag === '1' || rawPoolFlag === 'true'

  const [poolReady, setPoolReady] = useState(false)
  const [activePool, setActivePool] = useState<Pool>('B')

  const [userId, setUserId] = useState('')
  const [loading, setLoading] = useState(true)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [mine, setMine] = useState<MyProfileData>({})

  const [filterMode, setFilterMode] = useState<FilterMode>('all')
  const [sortMode, setSortMode] = useState<SortMode>('best')
  const [sortOpen, setSortOpen] = useState(false)

  const [dismissingIds, setDismissingIds] = useState<string[]>([])
  const [knockedIds, setKnockedIds] = useState<string[]>([])
  const [priorityIds, setPriorityIds] = useState<string[]>([])

  const [toast, setToast] = useState<{ msg: string; tone: ToastTone }>({ msg: '', tone: '' })
  const [matchToast, setMatchToast] = useState<{ open: boolean; name: string; subjects: number; schedule: number; matchId: string | null }>({
    open: false,
    name: '',
    subjects: 0,
    schedule: 0,
    matchId: null,
  })

  const [profilePanel, setProfilePanel] = useState<ProfilePanelState | null>(null)
  const [panelMenuOpen, setPanelMenuOpen] = useState(false)
  const [lockFlash, setLockFlash] = useState(false)
  const [portalReady, setPortalReady] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const sortRef = useRef<HTMLDivElement | null>(null)
  const panelScrollRef = useRef<HTMLDivElement | null>(null)
  const isEligibleForPoolB = (profile: Profile): boolean => (
    Boolean(profile.is_dummy) || isEligibleForCrossPoolDiscover(profile.pool_onboarding, profile.onboarding_completed, profile.looking_for)
  )

  const cards = useMemo(() => buildCards(profiles, mine), [profiles, mine])

  const visibleCards = useMemo(() => {
    let next = cards.filter((card) => !dismissingIds.includes(card.profile.id))

    if (filterMode === 'dept' && mine.department) {
      const dept = mine.department.trim().toLowerCase()
      next = next.filter((card) => (card.profile.department || '').trim().toLowerCase() === dept)
    }

    if (filterMode === 'interest') {
      next = next.filter((card) => card.sharedTags.length > 0)
    }

    if (filterMode === 'buddies') {
      next = next.filter((card) => card.schedulePct >= 58 || card.subjectsPct >= 46)
    }

    next.sort((a, b) => {
      if (sortMode === 'recent') {
        return b.activityTs - a.activityTs
      }
      if (sortMode === 'new') {
        return b.createdTs - a.createdTs
      }
      if (a.corridorScore !== b.corridorScore) return b.corridorScore - a.corridorScore
      if (a.subjectsPct !== b.subjectsPct) return b.subjectsPct - a.subjectsPct
      return b.schedulePct - a.schedulePct
    })

    return next
  }, [cards, dismissingIds, filterMode, mine.department, sortMode])

  const corridorCount = Math.max(visibleCards.length, 0)
  const deptCount = useMemo(() => {
    if (!mine.department) return 0
    return cards.filter((card) => (card.profile.department || '').toLowerCase() === mine.department?.toLowerCase()).length
  }, [cards, mine.department])

  const deferredSearch = useDeferredValue(searchQuery).trim().toLowerCase()

  const searchResults = useMemo(() => {
    const rows = cards.map((card) => ({
      card,
      blob: [
        card.profile.name,
        card.profile.year,
        card.profile.department,
        card.profile.programme,
        card.profile.hostel,
        ...(card.profile.interests || []),
        ...((card.profile.prompt_responses || []).flatMap((prompt) => [prompt.question, prompt.answer])),
      ]
        .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
        .join(' ')
        .toLowerCase(),
      meta: [card.profile.department, card.profile.year, card.profile.hostel].filter(Boolean).join(' · ') || 'IIT Bombay',
      hint:
        card.sharedTags.length > 0
          ? `Shared: ${card.sharedTags.join(' · ')}`
          : card.supportTags.length > 0
            ? `Around: ${card.supportTags.slice(0, 2).join(' · ')}`
            : 'Corridor signal',
    }))

    if (!deferredSearch) return rows.slice(0, 8)
    return rows.filter((row) => row.blob.includes(deferredSearch))
  }, [cards, deferredSearch])

  useEffect(() => {
    let mounted = true

    const onPoolChange = (event: Event) => {
      const next = (event as CustomEvent<Pool>).detail
      if (next !== 'A' && next !== 'B') return
      if (next === 'A') {
        router.replace('/discover')
        return
      }
      setActivePool('B')
      setPoolReady(true)
    }

    window.addEventListener('connexa:pool-change', onPoolChange as EventListener)
    const saved = window.localStorage.getItem('connexa_active_pool')
    const initialPool: Pool = saved === 'A' || saved === 'B' ? saved : 'B'
    if (initialPool === 'B') {
      setActivePool('B')
      setPoolReady(true)
    }

    async function hydrateFromProfilePool() {
      // If localStorage already says 'B', trust it — the user intentionally switched here.
      // Only consult the DB when localStorage has no valid pool value.
      if (saved === 'B') {
        if (!mounted) return
        setActivePool('B')
        setPoolReady(true)
        return
      }

      if (saved === 'A') {
        // localStorage explicitly says Pool A — redirect to Pool A discover.
        if (!mounted) return
        router.replace('/discover')
        return
      }

      // No valid localStorage — resolve from profile DB as initial seed.
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!mounted || !user) return

      const profileQuery = await supabase
        .from('profiles')
        .select('primary_pool, looking_for')
        .eq('id', user.id)
        .maybeSingle()

      const row = (profileQuery.data || null) as { primary_pool?: string | null; looking_for?: string | null } | null
      const resolved = resolvePoolForWrite({
        primary_pool: row?.primary_pool ?? null,
        looking_for: row?.looking_for ?? null,
        local_pool: saved,
        fallback_pool: 'B',
      })

      if (!mounted) return
      window.localStorage.setItem('connexa_active_pool', resolved)
      window.dispatchEvent(new CustomEvent('connexa:pool-change', { detail: resolved }))

      if (resolved === 'A') {
        router.replace('/discover')
        return
      }
      setActivePool('B')
      setPoolReady(true)
    }

    void hydrateFromProfilePool()

    return () => {
      mounted = false
      window.removeEventListener('connexa:pool-change', onPoolChange as EventListener)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router])

  useEffect(() => {
    if (!poolReady || activePool !== 'B') return
    void loadProfiles()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poolReady, activePool])

  useEffect(() => {
    if (!toast.msg) return
    const t = window.setTimeout(() => setToast({ msg: '', tone: '' }), 2600)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    setPortalReady(true)
  }, [])

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (!sortRef.current) return
      if (sortRef.current.contains(event.target as Node)) return
      setSortOpen(false)
    }

    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  useEffect(() => {
    if (!profilePanel) return

    const { body, documentElement } = document
    const prevBodyOverflow = body.style.overflow
    const prevHtmlOverflow = documentElement.style.overflow
    body.style.overflow = 'hidden'
    documentElement.style.overflow = 'hidden'

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setProfilePanel(null)
        setLockFlash(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      body.style.overflow = prevBodyOverflow
      documentElement.style.overflow = prevHtmlOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [profilePanel])

  useEffect(() => {
    if (!profilePanel || !panelScrollRef.current) return

    const root = panelScrollRef.current
    const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-wave-section="true"]'))
    if (sections.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add(styles.waveVisible)
            observer.unobserve(entry.target)
          }
        })
      },
      { root, threshold: 0.22, rootMargin: '0px 0px -8% 0px' },
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [profilePanel])

  async function loadProfiles() {
    setLoading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.replace('/login')
        return
      }

      setUserId(user.id)

      const primaryMyProfileQuery = await supabase
        .from('profiles')
        .select('corridor_prefs, interests, department, pool_onboarding, onboarding_completed, looking_for')
        .eq('id', user.id)
        .maybeSingle()

      let myProfile = primaryMyProfileQuery.data
      if (isPoolSchemaMissingError(primaryMyProfileQuery.error)) {
        const fallbackMyProfileQuery = await supabase
          .from('profiles')
          .select('corridor_prefs, interests, department, onboarding_completed, looking_for')
          .eq('id', user.id)
          .maybeSingle()
        myProfile = fallbackMyProfileQuery.data
      }

      const myData = (myProfile as MyProfileData | null) || {}
      setMine(myData)

      if (!isPoolComplete(myData.pool_onboarding, 'B', myData.onboarding_completed, myData.looking_for)) {
        router.replace(onboardingEntryForPool('B', true))
        return
      }

      const skips = readSkips()

      const [{ data: likes }, { data: blocks }, { data: persistedSkips }] = await Promise.all([
        supabase.from('likes').select('to_user').eq('from_user', user.id).eq('pool', 'B'),
        supabase.from('blocks').select('blocked_id').eq('blocker_id', user.id),
        supabase.from('discover_skips').select('skipped_user_id').eq('user_id', user.id).eq('pool', 'B'),
      ])

      const seen = [
        ...(likes?.map((item: { to_user: string }) => item.to_user) || []),
        ...(blocks?.map((item: { blocked_id: string }) => item.blocked_id) || []),
        ...(persistedSkips?.map((item: { skipped_user_id: string }) => item.skipped_user_id) || []),
        ...Array.from(skips),
        user.id,
      ]

      let query = supabase
        .from('profiles')
        .select('*')
        .eq('is_visible', true)
        .not('name', 'is', null)
        .not('id', 'eq', user.id)

      const withoutSelf = seen.filter((id) => id !== user.id)
      if (withoutSelf.length > 0) {
        query = query.not('id', 'in', `(${withoutSelf.join(',')})`)
      }

      const { data } = await query
      const fetched = (data as Profile[]) || []
      const eligibleProfiles = fetched.filter(isEligibleForPoolB)
      const candidateProfiles = eligibleProfiles.length > 0 ? eligibleProfiles : DUMMY_POOL_B_PROFILES
      const candidateIds = candidateProfiles.map((profile) => profile.id)

      const { data: priorityRows } = await supabase
        .from('profile_priority_marks')
        .select('target_user_id')
        .eq('user_id', user.id)
        .eq('pool', 'B')
        .in('target_user_id', candidateIds)

      setPriorityIds(((priorityRows || []) as Array<{ target_user_id: string }>).map((row) => row.target_user_id))

      const [{ data: reliabilityRows }, { data: birthdateRows }] = await Promise.all([
        supabase
          .from('study_reliability')
          .select('user_id, score')
          .in('user_id', candidateIds),
        supabase
          .from('profile_birthdates')
          .select('user_id, dob')
          .in('user_id', candidateIds),
      ])

      const reliabilityById = new Map<string, number>(
        ((reliabilityRows || []) as Array<{ user_id: string; score: unknown }>).map((row) => [
          row.user_id,
          Number(row.score) || 0,
        ]),
      )

      const dobById = new Map<string, string | null>(
        ((birthdateRows || []) as Array<{ user_id: string; dob: string | null }>).map((row) => [row.user_id, row.dob ?? null]),
      )

      const merged = candidateProfiles.map((profile) => ({
        ...profile,
        reliability_score: reliabilityById.get(profile.id) ?? null,
        dob: dobById.get(profile.id) ?? profile.dob ?? null,
      }))

      merged.sort((a, b) => {
        const aAlign = corridorAlignmentScore(myData.corridor_prefs, a.corridor_prefs, a.reliability_score)
        const bAlign = corridorAlignmentScore(myData.corridor_prefs, b.corridor_prefs, b.reliability_score)
        if (aAlign !== bAlign) return bAlign - aAlign

        const aOverlap = overlapCount(myData.interests, a.interests)
        const bOverlap = overlapCount(myData.interests, b.interests)
        if (aOverlap !== bOverlap) return bOverlap - aOverlap
        return 0
      })

      setProfiles(merged)
    } catch {
      setProfiles(DUMMY_POOL_B_PROFILES)
      showToast('Fallback feed loaded', 'rose')
    } finally {
      setLoading(false)
    }
  }

  function showToast(msg: string, tone: ToastTone = '') {
    setToast({ msg, tone })
  }

  function persistSkip(profileId: string) {
    const set = readSkips()
    set.add(profileId)
    writeSkips(set)
  }

  function handleWalkPast(profileId: string, name: string | null) {
    if (dismissingIds.includes(profileId)) return
    sfx.discoverSkip()
    setDismissingIds((prev) => [...prev, profileId])
    window.setTimeout(() => {
      setProfiles((prev) => prev.filter((profile) => profile.id !== profileId))
      setDismissingIds((prev) => prev.filter((id) => id !== profileId))
      persistSkip(profileId)
      if (userId) {
        void supabase
          .from('discover_skips')
          .upsert({ user_id: userId, skipped_user_id: profileId, pool: 'B' }, { onConflict: 'user_id,skipped_user_id,pool' })
      }
      showToast(`Walked past ${name || 'door'}`)
    }, 240)
  }

  async function togglePriority(profileId: string) {
    if (!userId) return
    const isPriority = priorityIds.includes(profileId)

    if (isPriority) {
      const { error } = await supabase
        .from('profile_priority_marks')
        .delete()
        .eq('user_id', userId)
        .eq('target_user_id', profileId)
        .eq('pool', 'B')
      if (error) {
        showToast('Could not update priority', 'rose')
        return
      }
      setPriorityIds((prev) => prev.filter((id) => id !== profileId))
      showToast('Priority removed')
      return
    }

    const { error } = await supabase
      .from('profile_priority_marks')
      .upsert({ user_id: userId, target_user_id: profileId, pool: 'B' }, { onConflict: 'user_id,target_user_id,pool' })

    if (error) {
      showToast('Could not update priority', 'rose')
      return
    }
    setPriorityIds((prev) => [...prev, profileId])
    showToast('Marked as priority', 'gold')
  }

  async function handleKnock(card: CorridorCard) {
    const profile = card.profile
    const alreadySignaled = knockedIds.includes(profile.id)
    sfx.discoverSelect(900)

    if (alreadySignaled) {
      if (profile.is_dummy) {
        setKnockedIds((prev) => prev.filter((id) => id !== profile.id))
        showToast('Signal withdrawn')
        return
      }

      if (!userId) {
        sfx.discoverWarning()
        showToast('Could not withdraw signal', 'rose')
        return
      }

      const { error } = await supabase
        .from('likes')
        .delete()
        .eq('from_user', userId)
        .eq('to_user', profile.id)
        .eq('pool', 'B')

      if (error) {
        sfx.discoverWarning()
        showToast('Could not withdraw signal', 'rose')
        return
      }

      setKnockedIds((prev) => prev.filter((id) => id !== profile.id))
      showToast('Signal withdrawn')
      return
    }

    setKnockedIds((prev) => [...prev, profile.id])

    if (profile.is_dummy) {
      showToast('Signal left at the door', 'gold')
      return
    }

    if (!userId) {
      sfx.discoverWarning()
      setKnockedIds((prev) => prev.filter((id) => id !== profile.id))
      showToast('Could not send signal', 'rose')
      return
    }

    const { error } = await supabase.from('likes').insert({ from_user: userId, to_user: profile.id, pool: 'B' })

    if (error) {
      sfx.discoverWarning()
      setKnockedIds((prev) => prev.filter((id) => id !== profile.id))
      showToast('Could not send signal', 'rose')
      return
    }

    showToast('Signal left at the door', 'gold')

    const { data: match } = await supabase
      .from('matches')
      .select('id')
      .eq('pool', 'B')
      .or(`and(user1.eq.${userId},user2.eq.${profile.id}),and(user1.eq.${profile.id},user2.eq.${userId})`)
      .maybeSingle()

    if (match) {
      sfx.discoverMatchReveal()
      setMatchToast({
        open: true,
        name: profile.name || 'them',
        subjects: card.subjectsPct,
        schedule: card.schedulePct,
        matchId: match.id,
      })
    }
  }

  function toggleSort(mode: SortMode) {
    sfx.discoverFilterChange()
    setSortMode(mode)
    setSortOpen(false)
  }

  function openProfilePanel(card: CorridorCard, source: 'discover' | 'search', matchLabel?: string) {
    sfx.discoverProfileOpen()
    setPanelMenuOpen(false)
    setProfilePanel({ card, source, matchLabel })
    if (source === 'search') {
      setLockFlash(true)
      window.setTimeout(() => setLockFlash(false), 1180)
      return
    }
    setLockFlash(false)
  }

  function closeProfilePanel() {
    sfx.discoverProfileClose()
    setPanelMenuOpen(false)
    setProfilePanel(null)
    setLockFlash(false)
  }

  async function handlePanelBlock() {
    if (!profilePanel || !userId) return
    setPanelMenuOpen(false)
    const targetId = profilePanel.card.profile.id
    if (targetId === userId) return

    const { error } = await supabase
      .from('blocks')
      .upsert({ blocker_id: userId, blocked_id: targetId }, { onConflict: 'blocker_id,blocked_id' })

    if (error) {
      sfx.discoverWarning()
      showToast('Could not block this signal', 'rose')
      return
    }

    sfx.discoverSkip()
    setProfiles((prev) => prev.filter((profile) => profile.id !== targetId))
    setPriorityIds((prev) => prev.filter((id) => id !== targetId))
    setProfilePanel(null)
    showToast('Signal blocked', 'rose')
  }

  async function handlePanelReport() {
    if (!profilePanel || !userId) return
    setPanelMenuOpen(false)
    const targetId = profilePanel.card.profile.id
    if (targetId === userId) return

    const { error } = await supabase
      .from('profile_reports')
      .insert({
        reporter_id: userId,
        reported_id: targetId,
        reason: 'discover_profile',
        source: 'discover-b',
      })

    if (error) {
      sfx.discoverWarning()
      showToast('Could not submit report', 'rose')
      return
    }

    sfx.discoverSelect(760)
    showToast('Report submitted', 'gold')
  }

  function handlePanelPass() {
    if (!profilePanel) return
    setPanelMenuOpen(false)
    handleWalkPast(profilePanel.card.profile.id, profilePanel.card.profile.name)
    closeProfilePanel()
  }

  if (!poolReady) {
    return <MotionPage as="main" className={styles.root} variant="fade-up" />
  }

  return (
    <MotionPage as="main" className={styles.root} variant="fade-up">
      <section className={styles.shell}>
        <div className={styles.wordmarkRow}>
          <span className={styles.wordmark}>connexa</span>
          <button
            type="button"
            className={styles.searchToggle}
            aria-label="Search the corridor"
            aria-expanded={searchOpen}
            onClick={() => {
              sfx.discoverSearchOpen()
              setSearchOpen(true)
            }}
            style={{
              position: 'fixed',
              top: 'calc(58px + env(safe-area-inset-top))',
              right: 16,
              zIndex: 49,
              width: 32,
              height: 32,
              borderRadius: 999,
              background: 'rgba(255, 255, 255, 0.055)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.35)',
              WebkitBackdropFilter: 'blur(20px) saturate(1.4)',
              backdropFilter: 'blur(20px) saturate(1.4)',
            }}
          >
            <SearchIcon size={16} active={searchOpen} />
          </button>
        </div>

        <div className={styles.fieldStats}>
          <div className={styles.fstat}>corridor<span>deep · IIT Bombay</span></div>
        </div>

        <header className={styles.ambientBar} aria-live="polite" aria-label={`${corridorCount} people in the corridor`}>
          <div className={styles.ambientPulse} aria-hidden="true" />
          <p className={styles.ambientCopy}>
            <strong>{corridorCount}</strong> doors open tonight
          </p>
          <span className={styles.ambientSep} aria-hidden="true" />
          <p className={styles.ambientSub}>{deptCount} in your department</p>
        </header>

        <div className={styles.filterBar}>
          <button type="button" className={`${styles.filterChip} ${filterMode === 'all' ? styles.active : ''}`} onClick={() => { sfx.discoverFilterChange(); setFilterMode('all') }}>
            <span className={styles.chipDot} />All
          </button>
          <button type="button" className={`${styles.filterChip} ${filterMode === 'dept' ? styles.active : ''}`} onClick={() => { sfx.discoverFilterChange(); setFilterMode('dept') }}>
            My Dept
          </button>
          <button type="button" className={`${styles.filterChip} ${filterMode === 'interest' ? styles.active : ''}`} onClick={() => { sfx.discoverFilterChange(); setFilterMode('interest') }}>
            Interest Alignment
          </button>
          <button type="button" className={`${styles.filterChip} ${filterMode === 'buddies' ? styles.active : ''}`} onClick={() => { sfx.discoverFilterChange(); setFilterMode('buddies') }}>
            Study Buddies
          </button>

          <span className={styles.flexFill} />

          <button
            type="button"
            className={styles.iconChip}
            onClick={() => {
              sfx.discoverSearchOpen()
              setFilterMode((prev) => {
                if (prev === 'all') return 'dept'
                if (prev === 'dept') return 'interest'
                if (prev === 'interest') return 'buddies'
                return 'all'
              })
            }}
            aria-label="Open advanced filters"
          >
            <FilterCorridorIcon size={14} active />
            Filters
          </button>

          <div ref={sortRef} className={styles.sortWrap}>
            <button type="button" className={styles.iconChip} onClick={() => { (sortOpen ? sfx.discoverSearchClose() : sfx.discoverSearchOpen()); setSortOpen((prev) => !prev) }} aria-label="Sort discover cards">
              <SortCorridorIcon size={14} active={sortOpen} />
              {sortMode === 'best' ? 'Best Alignment' : sortMode === 'recent' ? 'Recently Active' : 'New in Corridor'}
            </button>
            {sortOpen ? (
              <div className={styles.sortMenu} role="menu" aria-label="Sort options">
                <button type="button" className={styles.sortOption} role="menuitem" onClick={() => toggleSort('best')}>Best Alignment</button>
                <button type="button" className={styles.sortOption} role="menuitem" onClick={() => toggleSort('recent')}>Recently Active</button>
                <button type="button" className={styles.sortOption} role="menuitem" onClick={() => toggleSort('new')}>New in Corridor</button>
              </div>
            ) : null}
          </div>

          {poolV2Enabled ? (
            <Link href="/pool-b" className={styles.iconChip} aria-label="Open Pool B room" onClick={() => sfx.discoverNavigate()}>
              Pool Room
            </Link>
          ) : null}
        </div>

        {loading ? (
          <div className={styles.grid}>
            {Array.from({ length: 3 }).map((_, idx) => (
              <article key={idx} className={`${styles.card} ${styles.skeletonCard}`} aria-hidden="true">
                <div className={styles.photoSkeleton} />
                <div className={styles.bodySkeleton}>
                  <div className={styles.skLineLg} />
                  <div className={styles.skLineSm} />
                  <div className={styles.skChipRow}>
                    <span className={styles.skChip} />
                    <span className={styles.skChip} />
                  </div>
                  <div className={styles.skLine} />
                  <div className={styles.skLine} />
                </div>
              </article>
            ))}
          </div>
        ) : null}

        {!loading && visibleCards.length > 0 ? (
          <div className={styles.grid}>
            {visibleCards.map((card) => {
              const profile = card.profile
              const isKnocked = knockedIds.includes(profile.id)
              const name = displayNameWithAge(profile)
              const photo = profile.photos?.[0]
              const tags = [...card.sharedTags, ...card.supportTags].slice(0, 3)

              return (
                <article
                  key={profile.id}
                  className={`${styles.card} ${isKnocked ? styles.cardKnocked : ''} ${dismissingIds.includes(profile.id) ? styles.cardDismissing : ''}`}
                  style={{ animationDelay: `${70 * visibleCards.indexOf(card)}ms` }}
                  role="article"
                  aria-label={`${name}, ${profile.department || 'IITB'}, ${card.subjectsPct}% subject match`}
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') openProfilePanel(card, 'discover')
                  }}
                >
                  <button
                    type="button"
                    className={styles.photoArea}
                    onClick={() => openProfilePanel(card, 'discover')}
                    aria-label={`Open details for ${name}`}
                  >
                    {photo ? <img src={photo} alt={`${name} profile`} className={styles.photoImg} /> : <span className={styles.photoFallback}>{name[0] || <AvatarOrbIcon size={20} />}</span>}
                    <span className={styles.deptBadge}>{`${profile.department || 'IITB'} · ${profile.year || 'Y1'}`}</span>
                    <span className={styles.presenceBadge} aria-label={`Online ${card.presenceLabel}`}>
                      <span className={`${styles.presenceDot} ${card.presenceLabel === 'Now' ? styles.now : ''}`} />
                      {card.presenceLabel}
                    </span>
                    {isKnocked ? (
                      <span className={styles.signalRing} aria-hidden="true">
                        <LightSignalIcon size={16} active />
                      </span>
                    ) : null}
                  </button>

                  <div className={styles.cardBody}>
                  <h3 className={styles.cardName}>{name}</h3>
                    <p className={styles.cardSub}>{[profile.programme || profile.department, profile.hostel].filter(Boolean).join(' · ')}</p>

                    <div className={styles.tagRow}>
                      {tags.length > 0 ? tags.map((tag, idx) => (
                        <span key={`${profile.id}-${tag}-${idx}`} className={`${styles.tag} ${idx < card.sharedTags.length ? styles.tagMatch : ''}`}>
                          {tag}
                        </span>
                      )) : <span className={styles.tag}>No tags</span>}
                    </div>

                    <div className={styles.affinityRow}>
                      <span className={styles.affinityLabel}>Subjects</span>
                      <span className={styles.affinityTrack}>
                        <span className={styles.affinityFillSage} style={{ width: `${card.subjectsPct}%` }} />
                      </span>
                      <span className={styles.affinityValue}>{card.subjectsPct}%</span>
                    </div>
                    <div className={styles.affinityRow}>
                      <span className={styles.affinityLabel}>Schedule</span>
                      <span className={styles.affinityTrack}>
                        <span className={styles.affinityFillAqua} style={{ width: `${card.schedulePct}%` }} />
                      </span>
                      <span className={styles.affinityValueAqua}>{card.schedulePct}%</span>
                    </div>
                  </div>

                  <div className={styles.cardFooter}>
                    <button
                      type="button"
                      className={`${styles.knockBtn} ${isKnocked ? styles.knocked : ''}`}
                      onClick={() => void handleKnock(card)}
                      aria-label={`Knock on ${name}'s door`}
                      aria-pressed={isKnocked}
                    >
                      <KnockIcon size={14} active={isKnocked} />
                      {isKnocked ? '↺ Withdraw' : '✦ Knock'}
                    </button>
                    <button
                      type="button"
                      className={styles.skipBtn}
                      onClick={() => handleWalkPast(profile.id, profile.name)}
                      aria-label={`Walk past ${name}`}
                    >
                      <WalkPastIcon size={14} />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        ) : null}

        {!loading && visibleCards.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyGlyph}>∅</span>
            <h2 className={styles.emptyTitle}>The corridor is still tonight</h2>
            <p className={styles.emptyText}>
              You have explored everyone in this window. New signals appear as the batch settles in.
            </p>
            <div className={styles.emptyCtas}>
              <button type="button" className={styles.ghostBtn} onClick={() => { sfx.discoverFilterChange(); setFilterMode('all') }}>Adjust filters</button>
              <Link href="/matches" className={styles.ghostBtn} onClick={() => sfx.discoverNavigate()}>View orbits instead</Link>
            </div>
          </div>
        ) : null}
      </section>

      {portalReady && profilePanel ? createPortal(
        <div className={styles.panelOverlay} onClick={closeProfilePanel} role="presentation">
          <div className={styles.panelFloatingHeader} onClick={(event) => event.stopPropagation()}>
            <div className={styles.panelBackWrap}>
              <button type="button" className={styles.panelBackBtn} onClick={closeProfilePanel} aria-label="Back to corridor">
                <BackIcon size={12} active />
                <span>Field</span>
              </button>
            </div>
            <div
              className={`${styles.panelSignalBadge} ${profilePanel.source === 'search' ? styles.panelSignalBadgeSearch : styles.panelSignalBadgeDiscover}`}
            >
              <span className={styles.panelSignalDot} />
              {profilePanel.source === 'search' ? 'Frequency Lock' : 'Doorstep Signal'}
            </div>
          </div>
          <section
            className={`${styles.panelShell} ${profilePanel.source === 'search' ? styles.panelShellSearch : styles.panelShellDiscover}`}
            onClick={(event) => event.stopPropagation()}
            aria-label={`${profilePanel.card.profile.name || 'Signal'} details`}
          >
            <div ref={panelScrollRef} className={styles.panelScroll}>
              <header className={styles.panelHero}>
                <div
                  className={styles.panelHeroBackdrop}
                  style={
                    profilePanel.card.profile.photos?.[0]
                      ? { backgroundImage: `linear-gradient(180deg, rgba(9, 8, 12, 0.04), rgba(9, 8, 12, 0.72)), url("${profilePanel.card.profile.photos[0]}")` }
                      : undefined
                  }
                />
                <div className={styles.heroScanLine} aria-hidden="true" />

                <div className={styles.panelAvatarWrap}>
                  <div className={styles.panelAvatarRing}>
                    {profilePanel.card.profile.photos?.[0] ? (
                      <img
                        src={profilePanel.card.profile.photos[0]}
                        alt={`${profilePanel.card.profile.name || 'Signal'} signal`}
                        className={styles.panelAvatarImage}
                      />
                    ) : (
                      <div className={styles.panelAvatarFallback}>{initialsFromName(profilePanel.card.profile.name)}</div>
                    )}
                  </div>
                </div>

                <div className={styles.panelIdentity}>
                  <p className={styles.panelEyebrow}>{corridorTitleFor(profilePanel.card.profile)}</p>
                  <h2 className={styles.panelName}>{displayNameWithAge(profilePanel.card.profile)}</h2>
                  <ProfileSignalBars />
                  <div className={styles.panelMetaRow}>
                    {profilePanel.card.profile.department ? (
                      <span className={`${styles.panelMetaChip} ${styles.panelMetaChipAqua}`}>{profilePanel.card.profile.department}</span>
                    ) : (
                      <span className={`${styles.panelMetaChip} ${styles.panelMetaChipAqua}`}>IIT Bombay</span>
                    )}
                    {profilePanel.card.profile.year ? (
                      <span className={`${styles.panelMetaChip} ${styles.panelMetaChipNeutral}`}>{profilePanel.card.profile.year}</span>
                    ) : null}
                    {profilePanel.card.profile.hostel ? (
                      <span className={`${styles.panelMetaChip} ${styles.panelMetaChipSage}`}>{profilePanel.card.profile.hostel}</span>
                    ) : null}
                  </div>
                  <div className={styles.panelInlineActions}>
                    <button
                      type="button"
                      className={`${styles.panelPrimaryAction} ${styles.panelInlinePrimary} ${knockedIds.includes(profilePanel.card.profile.id) ? styles.panelPrimaryActionSent : ''}`}
                      onClick={() => void handleKnock(profilePanel.card)}
                    >
                      <LightSignalIcon size={16} active={knockedIds.includes(profilePanel.card.profile.id)} />
                      {knockedIds.includes(profilePanel.card.profile.id) ? 'Withdraw Signal' : 'Send Signal'}
                    </button>
                    <button
                      type="button"
                      className={styles.panelIconAction}
                      onClick={() => void togglePriority(profilePanel.card.profile.id)}
                      aria-label="Priority mark"
                      aria-pressed={priorityIds.includes(profilePanel.card.profile.id)}
                    >
                      <span aria-hidden="true">{priorityIds.includes(profilePanel.card.profile.id) ? '★' : '☆'}</span>
                    </button>
                    <div className={styles.panelMenuWrap}>
                      <button
                        type="button"
                        className={styles.panelIconAction}
                        onClick={() => setPanelMenuOpen((open) => !open)}
                        aria-label="More actions"
                        aria-expanded={panelMenuOpen}
                        aria-haspopup="menu"
                      >
                        <span aria-hidden="true">•••</span>
                      </button>
                      {panelMenuOpen ? (
                        <div className={styles.panelMenu} role="menu" aria-label="Signal actions">
                          <button type="button" className={styles.panelMenuItem} role="menuitem" onClick={handlePanelBlock}>
                            <BlockIcon size={14} />
                            <span>Block</span>
                          </button>
                          <button type="button" className={styles.panelMenuItem} role="menuitem" onClick={handlePanelReport}>
                            <ReportIcon size={14} />
                            <span>Report</span>
                          </button>
                          <button type="button" className={styles.panelMenuItem} role="menuitem" onClick={handlePanelPass}>
                            <WalkPastIcon size={14} />
                            <span>Pass</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </header>

              <div className={styles.panelBody}>
                {profilePanel.source === 'search' ? (
                  <section data-wave-section="true" className={`${styles.waveSection} ${styles.waveToneAqua}`}>
                    <div className={styles.waveHeader}>
                      <span className={styles.waveLabel}>Signal Lock</span>
                    </div>
                    <svg className={styles.waveLineSvg} height="18" viewBox="0 0 375 18" preserveAspectRatio="none" aria-hidden="true">
                      <path className={`${styles.wavePath} ${styles.wavePathAqua}`} d="M0 9 C30 9, 40 3, 60 3 S90 15, 110 15 S140 3, 160 3 S190 15, 210 9 S240 3, 260 9 S300 15, 320 9 S355 3, 375 9" />
                    </svg>
                    <div className={`${styles.panelHighlightCard} ${styles.waveContent}`}>
                      <p className={styles.panelHighlightText}>
                        {profilePanel.matchLabel || 'This result aligned closely enough to bring the full signal into focus.'}
                      </p>
                    </div>
                  </section>
                ) : (
                  <section data-wave-section="true" className={`${styles.waveSection} ${styles.waveToneAqua} ${styles.aboutSection}`}>
                    <div className={styles.waveHeader}>
                      <span className={styles.waveLabel}>About</span>
                    </div>
                    <svg className={styles.waveLineSvg} height="18" viewBox="0 0 375 18" preserveAspectRatio="none" aria-hidden="true">
                      <path className={`${styles.wavePath} ${styles.wavePathAqua}`} d="M0 9 C30 9, 40 3, 60 3 S90 15, 110 15 S140 3, 160 3 S190 15, 210 9 S240 3, 260 9 S300 15, 320 9 S355 3, 375 9" />
                    </svg>
                    <div className={`${styles.panelHighlightCard} ${styles.waveContent}`}>
                      <p className={styles.panelHighlightText}>{aboutSummaryPreviewFor(profilePanel.card)}</p>
                    </div>
                  </section>
                )}

                <section data-wave-section="true" className={`${styles.waveSection} ${styles.waveToneSage} ${styles.subjectsSection}`}>
                  <div className={styles.waveHeader}>
                    <span className={styles.waveLabel}>Current Subjects</span>
                  </div>
                  <svg className={styles.waveLineSvg} height="18" viewBox="0 0 375 18" preserveAspectRatio="none" aria-hidden="true">
                    <path className={`${styles.wavePath} ${styles.wavePathSage}`} d="M0 9 C20 9, 35 2, 55 2 S80 16, 100 9 S130 2, 155 9 S185 16, 210 9 S240 2, 265 9 S295 16, 320 9 S350 2, 375 9" />
                  </svg>
                  <div className={`${styles.subjectsCard} ${styles.waveContent}`}>
                    <div className={styles.subjectsGrid}>
                      {currentSubjectsFor(profilePanel.card).map((subject, idx) => (
                        <span
                          key={`${profilePanel.card.profile.id}-subject-${subject}-${idx}`}
                          className={`${styles.subjectChip} ${
                            idx === 0
                              ? styles.subjectChipAqua
                              : idx === 1
                                ? styles.subjectChipAquaSoft
                                : idx === 2
                                  ? styles.subjectChipSage
                                  : idx === 3
                                    ? styles.subjectChipSage
                                  : styles.subjectChipNeutral
                          }`}
                        >
                          {subject}
                        </span>
                      ))}
                    </div>
                  </div>
                </section>

                <section data-wave-section="true" className={`${styles.waveSection} ${styles.waveToneLav} ${styles.profileSection}`}>
                  <div className={styles.waveHeader}>
                    <span className={styles.waveLabel}>Transmissions</span>
                    <span className={styles.sectionTrace}>Opening cues</span>
                  </div>
                  <svg className={styles.waveLineSvg} height="18" viewBox="0 0 375 18" preserveAspectRatio="none" aria-hidden="true">
                    <path className={`${styles.wavePath} ${styles.wavePathLav}`} d="M0 9 C20 9, 35 5, 55 5 S80 13, 100 9 S125 5, 150 9 S175 13, 200 9 S225 5, 250 9 S275 13, 300 9 S325 5, 350 9 S365 13, 375 9" />
                  </svg>
                  <div className={styles.waveContent}>
                    <div className={styles.promptStack}>
                    {(profilePanel.card.profile.prompt_responses || []).slice(0, 2).map((prompt, idx) => (
                      <article key={`${profilePanel.card.profile.id}-panel-prompt-${idx}`} className={styles.promptCard}>
                        <span className={styles.promptIndex}>{idx === 0 ? 'A' : 'B'}</span>
                        <h3>{prompt.question || 'Study prompt'}</h3>
                        <p>{prompt.answer || 'No response shared yet.'}</p>
                      </article>
                    ))}
                    {(profilePanel.card.profile.prompt_responses || []).length === 0 ? (
                      <article className={styles.promptCard}>
                        <span className={styles.promptIndex}>A</span>
                        <h3>Opening cue</h3>
                        <p>No transmission shared yet. Start with the department, hostel, or a calm study ask.</p>
                      </article>
                    ) : null}
                    </div>
                  </div>
                </section>
              </div>
            </div>

          </section>
        </div>
      , document.body) : null}

      {portalReady ? createPortal(
        <div className={`${styles.frequencyLock} ${lockFlash ? styles.frequencyLockActive : ''}`} aria-hidden={!lockFlash}>
          <div className={styles.frequencyLockText}>Frequency Lock</div>
        </div>,
        document.body,
      ) : null}

      <div className={`${styles.toast} ${toast.msg ? styles.toastShow : ''} ${toast.tone ? styles[`tone${toast.tone[0].toUpperCase()}${toast.tone.slice(1)}`] : ''}`}>
        {toast.msg}
      </div>

      <DiscoverSearchSheet
        open={searchOpen}
        accent="sage"
        eyebrow="Field Search"
        title="Find a signal"
        placeholder="Search by name, hostel, department, interest..."
        query={searchQuery}
        status={
          deferredSearch
            ? `${searchResults.length} ${searchResults.length === 1 ? 'signal' : 'signals'} matched`
            : `${cards.length} signals ready to search`
        }
        emptyTitle="No signals answered that search."
        emptyBody="Try a broader cue like a hostel, department, or one shared interest."
        onQueryChange={setSearchQuery}
        onClose={() => {
          sfx.discoverSearchClose()
          setSearchOpen(false)
          setSearchQuery('')
        }}
      >
        {searchResults.map((result) => (
          <button
            key={result.card.profile.id}
            type="button"
            className={styles.searchResult}
            onClick={() => {
              sfx.discoverSearchClose()
              setSearchOpen(false)
              setSearchQuery('')
              openProfilePanel(
                result.card,
                'search',
                deferredSearch ? `Matched on "${searchQuery.trim()}"` : result.hint,
              )
            }}
          >
            <div className={styles.searchResultHead}>
              <span className={styles.searchResultName}>{displayNameWithAge(result.card.profile)}</span>
              <span className={styles.searchResultScore}>{Math.round(result.card.corridorScore)} align</span>
            </div>
            <div className={styles.searchResultMeta}>{result.meta}</div>
            <div className={styles.searchResultHint}>{result.hint}</div>
          </button>
        ))}
      </DiscoverSearchSheet>

      <div
        className={`${styles.matchToast} ${matchToast.open ? styles.matchToastShow : ''}`}
        role="alertdialog"
        aria-live="assertive"
        aria-label={`Study orbit with ${matchToast.name}`}
      >
        <div className={styles.matchTopRow}>
          <DoorOpenIcon size={14} active />
          <span>✦ Mutual study orbit</span>
        </div>
        <h3>The door opened.</h3>
        <p>You and {matchToast.name} both knocked. Your corridor connection is now live.</p>
        <div className={styles.matchStats}>
          <div>
            <small>Subjects</small>
            <strong>{matchToast.subjects}%</strong>
          </div>
          <div>
            <small>Schedule</small>
            <strong>{matchToast.schedule}%</strong>
          </div>
        </div>
        <button
          type="button"
          className={styles.matchPrimary}
          onClick={() => {
            const matchId = matchToast.matchId
            sfx.discoverNavigate()
            setMatchToast({ open: false, name: '', subjects: 0, schedule: 0, matchId: null })
            if (matchId) {
              router.push(`/chat/${matchId}?from=discover-match`)
              return
            }
            router.push('/chat?notice=new-match')
          }}
        >
          Open transmission
        </button>
        <button
          type="button"
          className={styles.matchSecondary}
          onClick={() => { sfx.discoverSkip(); setMatchToast({ open: false, name: '', subjects: 0, schedule: 0, matchId: null }) }}
        >
          Maybe later
        </button>
      </div>
    </MotionPage>
  )
}
