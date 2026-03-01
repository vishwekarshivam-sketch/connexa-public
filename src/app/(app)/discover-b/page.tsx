'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { AvatarOrbIcon } from '@/components/icons'
import { DoorOpenIcon, FilterCorridorIcon, KnockIcon, LightSignalIcon, SortCorridorIcon, WalkPastIcon } from '@/components/icons/discover-b-icons'
import { corridorAlignmentScore } from '@/lib/study'
import { isPoolComplete, isPoolSchemaMissingError, onboardingEntryForPool, resolvePoolForWrite } from '@/lib/pool-onboarding'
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

export default function DiscoverBPage() {
  const router = useRouter()
  const supabase = createClient()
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

  const [toast, setToast] = useState<{ msg: string; tone: ToastTone }>({ msg: '', tone: '' })
  const [matchToast, setMatchToast] = useState<{ open: boolean; name: string; subjects: number; schedule: number }>({
    open: false,
    name: '',
    subjects: 0,
    schedule: 0,
  })

  const [preview, setPreview] = useState<Profile | null>(null)
  const sortRef = useRef<HTMLDivElement | null>(null)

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
    function onDocClick(event: MouseEvent) {
      if (!sortRef.current) return
      if (sortRef.current.contains(event.target as Node)) return
      setSortOpen(false)
    }

    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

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

      const [{ data: likes }, { data: blocks }] = await Promise.all([
        supabase.from('likes').select('to_user').eq('from_user', user.id),
        supabase.from('blocks').select('blocked_id').eq('blocker_id', user.id),
      ])

      const seen = [
        ...(likes?.map((item: { to_user: string }) => item.to_user) || []),
        ...(blocks?.map((item: { blocked_id: string }) => item.blocked_id) || []),
        ...Array.from(skips),
        user.id,
      ]

      let query = supabase
        .from('profiles')
        .select('*')
        .eq('is_visible', true)
        .eq('onboarding_completed', true)
        .not('name', 'is', null)
        .not('id', 'eq', user.id)

      const withoutSelf = seen.filter((id) => id !== user.id)
      if (withoutSelf.length > 0) {
        query = query.not('id', 'in', `(${withoutSelf.join(',')})`)
      }

      const { data } = await query
      const fetched = (data as Profile[]) || []
      const candidateProfiles = fetched.length > 0 ? fetched : DUMMY_POOL_B_PROFILES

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
    setDismissingIds((prev) => [...prev, profileId])
    window.setTimeout(() => {
      setProfiles((prev) => prev.filter((profile) => profile.id !== profileId))
      setDismissingIds((prev) => prev.filter((id) => id !== profileId))
      persistSkip(profileId)
      showToast(`Walked past ${name || 'door'}`)
    }, 240)
  }

  async function handleKnock(card: CorridorCard) {
    const profile = card.profile
    if (knockedIds.includes(profile.id)) return

    setKnockedIds((prev) => [...prev, profile.id])

    if (profile.is_dummy) {
      showToast('Signal left at the door', 'gold')
      return
    }

    if (!userId) {
      setKnockedIds((prev) => prev.filter((id) => id !== profile.id))
      showToast('Could not send signal', 'rose')
      return
    }

    const { error } = await supabase.from('likes').insert({ from_user: userId, to_user: profile.id, pool: 'B' })

    if (error) {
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
      setMatchToast({
        open: true,
        name: profile.name || 'them',
        subjects: card.subjectsPct,
        schedule: card.schedulePct,
      })
    }
  }

  function toggleSort(mode: SortMode) {
    setSortMode(mode)
    setSortOpen(false)
  }

  if (!poolReady) {
    return <main className={styles.root} />
  }

  return (
    <main className={styles.root}>
      <section className={styles.shell}>
        <header className={styles.ambientBar} aria-live="polite" aria-label={`${corridorCount} people in the corridor`}>
          <div className={styles.ambientPulse} aria-hidden="true" />
          <p className={styles.ambientCopy}>
            <strong>{corridorCount}</strong> doors open tonight
          </p>
          <span className={styles.ambientSep} aria-hidden="true" />
          <p className={styles.ambientSub}>{deptCount} in your department</p>
        </header>

        <div className={styles.filterBar}>
          <button type="button" className={`${styles.filterChip} ${filterMode === 'all' ? styles.active : ''}`} onClick={() => setFilterMode('all')}>
            <span className={styles.chipDot} />All
          </button>
          <button type="button" className={`${styles.filterChip} ${filterMode === 'dept' ? styles.active : ''}`} onClick={() => setFilterMode('dept')}>
            My Dept
          </button>
          <button type="button" className={`${styles.filterChip} ${filterMode === 'interest' ? styles.active : ''}`} onClick={() => setFilterMode('interest')}>
            Interest Match
          </button>
          <button type="button" className={`${styles.filterChip} ${filterMode === 'buddies' ? styles.active : ''}`} onClick={() => setFilterMode('buddies')}>
            Study Buddies
          </button>

          <span className={styles.flexFill} />

          <button
            type="button"
            className={styles.iconChip}
            onClick={() => showToast('Advanced filters in next pass')}
            aria-label="Open advanced filters"
          >
            <FilterCorridorIcon size={14} active />
            Filters
          </button>

          <div ref={sortRef} className={styles.sortWrap}>
            <button type="button" className={styles.iconChip} onClick={() => setSortOpen((prev) => !prev)} aria-label="Sort discover cards">
              <SortCorridorIcon size={14} active={sortOpen} />
              {sortMode === 'best' ? 'Best Match' : sortMode === 'recent' ? 'Recently Active' : 'New in Corridor'}
            </button>
            {sortOpen ? (
              <div className={styles.sortMenu} role="menu" aria-label="Sort options">
                <button type="button" className={styles.sortOption} role="menuitem" onClick={() => toggleSort('best')}>Best Match</button>
                <button type="button" className={styles.sortOption} role="menuitem" onClick={() => toggleSort('recent')}>Recently Active</button>
                <button type="button" className={styles.sortOption} role="menuitem" onClick={() => toggleSort('new')}>New in Corridor</button>
              </div>
            ) : null}
          </div>

          {poolV2Enabled ? (
            <Link href="/pool-b" className={styles.iconChip} aria-label="Open Pool B room">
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
              const name = profile.name || 'Unknown'
              const photo = profile.photos?.[0]
              const tags = [...card.sharedTags, ...card.supportTags].slice(0, 3)

              return (
                <article
                  key={profile.id}
                  className={`${styles.card} ${isKnocked ? styles.cardKnocked : ''} ${dismissingIds.includes(profile.id) ? styles.cardDismissing : ''}`}
                  role="article"
                  aria-label={`${name}, ${profile.department || 'IITB'}, ${card.subjectsPct}% subject match`}
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') setPreview(profile)
                  }}
                >
                  <button type="button" className={styles.photoArea} onClick={() => setPreview(profile)} aria-label={`Open details for ${name}`}>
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
                      {isKnocked ? '✦ Knocked' : '✦ Knock'}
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
              You have explored everyone in this window. New profiles join as the batch settles in.
            </p>
            <div className={styles.emptyCtas}>
              <button type="button" className={styles.ghostBtn} onClick={() => setFilterMode('all')}>Adjust filters</button>
              <Link href="/matches" className={styles.ghostBtn}>View matches instead</Link>
            </div>
          </div>
        ) : null}
      </section>

      {preview ? (
        <div className={styles.previewOverlay} onClick={() => setPreview(null)} role="presentation">
          <section className={styles.previewCard} onClick={(event) => event.stopPropagation()}>
            <div className={styles.previewHead}>
              <h3>{preview.name || 'Unknown'}</h3>
              <button type="button" onClick={() => setPreview(null)} aria-label="Close details">Close</button>
            </div>
            <p>{[preview.department, preview.year, preview.hostel].filter(Boolean).join(' · ') || 'IIT Bombay'}</p>
            <div className={styles.previewPrompts}>
              {(preview.prompt_responses || []).slice(0, 2).map((prompt, idx) => (
                <article key={`${preview.id}-tx-${idx}`}>
                  <h4>{prompt.question || 'Study prompt'}</h4>
                  <p>{prompt.answer || 'No response shared yet.'}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      <div className={`${styles.toast} ${toast.msg ? styles.toastShow : ''} ${toast.tone ? styles[`tone${toast.tone[0].toUpperCase()}${toast.tone.slice(1)}`] : ''}`}>
        {toast.msg}
      </div>

      <div
        className={`${styles.matchToast} ${matchToast.open ? styles.matchToastShow : ''}`}
        role="alertdialog"
        aria-live="assertive"
        aria-label={`Study match with ${matchToast.name}`}
      >
        <div className={styles.matchTopRow}>
          <DoorOpenIcon size={14} active />
          <span>✦ Mutual study match</span>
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
            setMatchToast((prev) => ({ ...prev, open: false }))
            router.push('/chat')
          }}
        >
          Message {matchToast.name}
        </button>
        <button type="button" className={styles.matchSecondary} onClick={() => setMatchToast((prev) => ({ ...prev, open: false }))}>
          Maybe later
        </button>
      </div>
    </main>
  )
}
