'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Dispatch,
  type SetStateAction,
  type TouchEvent as ReactTouchEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react'
import clsx from 'clsx'
import { createClient } from '@/lib/supabase/client'
import {
  AiModeIcon,
  AnonymousPostIcon,
  CommentThreadIcon,
  DistanceMarkerIcon,
  HostelNodeIcon,
  HotScoreIcon,
  OpenArrowIcon,
  SearchIcon,
  StudyAutoCloseIcon,
} from '@/components/icons'
import AppTopBack from '@/components/AppTopBack'
import { useSFX } from '@/lib/sfx'
import styles from './tea-feed.module.css'

type FeedTab = 'hot' | 'confessions' | 'tea' | 'quiet'
type PostType = 'confession' | 'gossip'
type ComposeMode = 'confession' | 'gossip'
type ReactionTone = 'gold' | 'aqua' | 'rose' | 'lavender' | 'sage'

type ResonanceMap = Record<ReactionTone, number>

type FeedPost = {
  id: string
  type: PostType
  location: string
  timeLabel: string
  text: string
  starCount: number
  eclipseCount: number
  knowCount: number
  starred: boolean
  eclipsed: boolean
  resonance: ResonanceMap
  isFresh: boolean
}

type TeaToast = {
  kind: 'success' | 'error' | 'info'
  message: string
}

const RESONANCE_ORDER: ReactionTone[] = ['gold', 'aqua', 'rose', 'lavender', 'sage']

const LOCATION_OPTIONS = [
  'Library - 3am',
  'Convo C Mess',
  'H13 Corridor',
  'Main Gate',
  'Lakeside',
  'SAC Building',
  'Observatory Deck',
  'Lecture Theatre - LT2',
  'Hostel Hill',
  'Gulmohar',
  'IC Mess',
  'Tansa Hostel',
  'QIP Reading Room',
  'The Slope',
  'VMCC',
  'Gate 2 - Late Night',
  'Nowhere in particular',
]

function formatTimeLabel(iso: string): string {
  const date = new Date(iso)
  const diffMs = Date.now() - date.getTime()
  const diffHours = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60)))
  if (diffHours < 1) return 'JUST NOW'
  if (diffHours < 24) return `${diffHours}H AGO`
  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays}D AGO`
}

function normalizeResonance(resonance: ResonanceMap): ResonanceMap {
  const total = RESONANCE_ORDER.reduce((sum, tone) => sum + resonance[tone], 0)
  if (total <= 0) {
    return { gold: 0, aqua: 0, rose: 0, lavender: 0, sage: 0 }
  }

  const normalized: Partial<ResonanceMap> = {}
  let remainder = 100

  for (let i = 0; i < RESONANCE_ORDER.length; i += 1) {
    const tone = RESONANCE_ORDER[i]
    if (i === RESONANCE_ORDER.length - 1) {
      normalized[tone] = Math.max(0, remainder)
      break
    }

    const value = Math.round((resonance[tone] / total) * 100)
    normalized[tone] = value
    remainder -= value
  }

  return normalized as ResonanceMap
}

function getEclipsePct(post: FeedPost): number {
  const total = post.starCount + post.eclipseCount
  if (total <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((post.eclipseCount / total) * 100)))
}

function getActivity(post: FeedPost): number {
  return post.starCount + post.knowCount + RESONANCE_ORDER.reduce((sum, tone) => sum + post.resonance[tone], 0)
}

export default function TeaFeedPage() {
  const supabase = useMemo(() => createClient(), [])
  const sfx = useSFX()
  const [activeTab, setActiveTab] = useState<FeedTab>('hot')
  const [posts, setPosts] = useState<FeedPost[]>([])
  const [nightlyMode, setNightlyMode] = useState(false)
  const [shootingStar, setShootingStar] = useState(false)
  const [constellationReplayKey, setConstellationReplayKey] = useState(0)

  const [composeOpen, setComposeOpen] = useState(false)
  const [composeMode, setComposeMode] = useState<ComposeMode>('confession')
  const [composeText, setComposeText] = useState('')
  const [composeMotionOffset, setComposeMotionOffset] = useState(0)
  const [anonGhost, setAnonGhost] = useState(true)
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null)
  const [locationOpen, setLocationOpen] = useState(false)

  const [starPulse, setStarPulse] = useState<Record<string, boolean>>({})
  const [eclipsePulse, setEclipsePulse] = useState<Record<string, boolean>>({})
  const [knowPulse, setKnowPulse] = useState<Record<string, boolean>>({})
  const [reactionPulse, setReactionPulse] = useState<Record<string, boolean>>({})
  const [segmentPulse, setSegmentPulse] = useState<Record<string, boolean>>({})
  const [enteringPostId, setEnteringPostId] = useState<string | null>(null)
  const [pressureWaveOn, setPressureWaveOn] = useState(false)
  const [toast, setToast] = useState<TeaToast | null>(null)
  const composeTextRef = useRef<HTMLTextAreaElement>(null)
  const locationWrapRef = useRef<HTMLDivElement>(null)
  const composeTouchYRef = useRef<number | null>(null)
  const timeoutIdsRef = useRef<number[]>([])

  const schedule = useCallback((fn: () => void, delayMs: number) => {
    const timeoutId = window.setTimeout(fn, delayMs)
    timeoutIdsRef.current.push(timeoutId)
  }, [])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2200)
    return () => window.clearTimeout(id)
  }, [toast])

  useEffect(() => {
    async function loadTeaFeed() {
      const { data: auth } = await supabase.auth.getUser()
      const userId = auth.user?.id

      const { data: teaPosts, error: postsError } = await supabase
        .from('tea_posts')
        .select('id, content, is_anonymous, hot_score, created_at')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(120)

      if (postsError || !teaPosts) {
        setToast({ kind: 'error', message: 'Could not load Tea feed.' })
        return
      }

      const typedPosts = teaPosts as {
        id: string
        content: string
        is_anonymous: boolean
        hot_score: number | null
        created_at: string
      }[]
      const postIds = typedPosts.map((post) => post.id)

      let votedSet = new Set<string>()
      let eclipsedSet = new Set<string>()
      let knownSet = new Set<string>()
      let resonanceByUser = new Map<string, ReactionTone>()

      if (userId) {
        const [{ data: votes }, { data: eclipses }, { data: knows }, { data: resonanceVotes }] = await Promise.all([
          supabase
            .from('tea_votes')
            .select('post_id')
            .eq('user_id', userId),
          supabase
            .from('tea_eclipses')
            .select('post_id')
            .eq('user_id', userId),
          supabase
            .from('tea_knows')
            .select('post_id')
            .eq('user_id', userId),
          supabase
            .from('tea_resonance_votes')
            .select('post_id, tone')
            .eq('user_id', userId),
        ])
        const voteRows = (votes || []) as { post_id: string }[]
        const eclipseRows = (eclipses || []) as { post_id: string }[]
        const knowRows = (knows || []) as { post_id: string }[]
        const resonanceRows = (resonanceVotes || []) as { post_id: string; tone: ReactionTone }[]

        votedSet = new Set(voteRows.map((vote) => vote.post_id))
        eclipsedSet = new Set(eclipseRows.map((eclipse) => eclipse.post_id))
        knownSet = new Set(knowRows.map((know) => know.post_id))
        resonanceByUser = new Map(resonanceRows.map((row) => [row.post_id, row.tone]))
      }

      const [{ data: allEclipses }, { data: allKnows }, { data: allResonanceVotes }] = await Promise.all([
        supabase
          .from('tea_eclipses')
          .select('post_id')
          .in('post_id', postIds),
        supabase
          .from('tea_knows')
          .select('post_id')
          .in('post_id', postIds),
        supabase
          .from('tea_resonance_votes')
          .select('post_id, tone')
          .in('post_id', postIds),
      ])

      const eclipseCountByPost = new Map<string, number>()
      const knowCountByPost = new Map<string, number>()
      const resonanceCountByPost = new Map<string, Record<ReactionTone, number>>()

      for (const row of (allEclipses || []) as { post_id: string }[]) {
        eclipseCountByPost.set(row.post_id, (eclipseCountByPost.get(row.post_id) || 0) + 1)
      }

      for (const row of (allKnows || []) as { post_id: string }[]) {
        knowCountByPost.set(row.post_id, (knowCountByPost.get(row.post_id) || 0) + 1)
      }

      for (const row of (allResonanceVotes || []) as { post_id: string; tone: ReactionTone }[]) {
        const bucket = resonanceCountByPost.get(row.post_id) || { gold: 0, aqua: 0, rose: 0, lavender: 0, sage: 0 }
        bucket[row.tone] += 1
        resonanceCountByPost.set(row.post_id, bucket)
      }

      const mappedPosts: FeedPost[] = typedPosts.map((post) => ({
        id: post.id,
        type: post.is_anonymous ? 'confession' : 'gossip',
        location: 'Campus signal',
        timeLabel: formatTimeLabel(post.created_at),
        text: post.content,
        starCount: post.hot_score ?? 0,
        eclipseCount: eclipseCountByPost.get(post.id) || 0,
        knowCount: knowCountByPost.get(post.id) || 0,
        starred: votedSet.has(post.id),
        eclipsed: eclipsedSet.has(post.id),
        resonance: normalizeResonance(resonanceCountByPost.get(post.id) || { gold: 0, aqua: 0, rose: 0, lavender: 0, sage: 0 }),
        isFresh: false,
      }))

      // Keep a slight pulse hint on previous reaction tone while preserving normalized bars.
      for (const mapped of mappedPosts) {
        const tone = resonanceByUser.get(mapped.id)
        if (tone) {
          mapped.resonance = normalizeResonance({
            ...mapped.resonance,
            [tone]: Math.max(mapped.resonance[tone], 1),
          })
        }
        if (knownSet.has(mapped.id)) {
          mapped.knowCount = Math.max(1, mapped.knowCount)
        }
      }

      setPosts(mappedPosts)
    }

    void loadTeaFeed()
  }, [supabase])

  useEffect(() => {
    return () => {
      timeoutIdsRef.current.forEach((id) => window.clearTimeout(id))
      timeoutIdsRef.current = []
    }
  }, [])

  useEffect(() => {
    if (!composeOpen) return
    const timeoutId = window.setTimeout(() => composeTextRef.current?.focus(), 180)
    return () => window.clearTimeout(timeoutId)
  }, [composeOpen])

  useEffect(() => {
    if (!composeOpen) {
      setComposeMotionOffset(0)
    }
  }, [composeOpen])

  useEffect(() => {
    if (!composeOpen || !locationOpen) return

    const onPointerDown = (event: MouseEvent) => {
      if (locationWrapRef.current && !locationWrapRef.current.contains(event.target as Node)) {
        setLocationOpen(false)
      }
    }

    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [composeOpen, locationOpen])

  const quietThreshold = 220

  const activePosts = useMemo(
    () => posts.filter((post) => post.isFresh || getActivity(post) >= quietThreshold),
    [posts],
  )

  const quietPosts = useMemo(
    () => posts.filter((post) => !post.isFresh && getActivity(post) < quietThreshold),
    [posts],
  )

  const tabPosts = useMemo(() => {
    if (activeTab === 'confessions') return posts.filter((post) => post.type === 'confession')
    if (activeTab === 'tea') return posts.filter((post) => post.type === 'gossip')
    if (activeTab === 'quiet') return quietPosts
    return posts
  }, [activeTab, posts, quietPosts])

  const charRemaining = 280 - composeText.length
  const composeBaseLift = composeOpen ? 72 : 0
  const composeLift = Math.min(composeBaseLift + composeMotionOffset, 128)
  const clampComposeMotion = (value: number) => Math.min(56, Math.max(0, value))

  const onComposeWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (!composeOpen) return
    event.preventDefault()
    setComposeMotionOffset((prev) => clampComposeMotion(prev + event.deltaY * 0.22))
  }

  const onComposeTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    composeTouchYRef.current = event.touches[0]?.clientY ?? null
  }

  const onComposeTouchMove = (event: ReactTouchEvent<HTMLDivElement>) => {
    const lastY = composeTouchYRef.current
    const currentY = event.touches[0]?.clientY
    if (lastY == null || currentY == null) return
    event.preventDefault()
    const delta = lastY - currentY
    composeTouchYRef.current = currentY
    setComposeMotionOffset((prev) => clampComposeMotion(prev + delta))
  }

  const pulseById = useCallback(
    (setter: Dispatch<SetStateAction<Record<string, boolean>>>, id: string, duration = 360) => {
      setter((prev) => ({ ...prev, [id]: true }))
      schedule(() => setter((prev) => ({ ...prev, [id]: false })), duration)
    },
    [schedule],
  )

  const pulseByKey = useCallback(
    (setter: Dispatch<SetStateAction<Record<string, boolean>>>, key: string, duration = 360) => {
      setter((prev) => ({ ...prev, [key]: true }))
      schedule(() => setter((prev) => ({ ...prev, [key]: false })), duration)
    },
    [schedule],
  )

  const updatePost = useCallback((id: string, updater: (post: FeedPost) => FeedPost) => {
    setPosts((prev) => prev.map((post) => (post.id === id ? updater(post) : post)))
  }, [])

  const onStarPost = (postId: string) => {
    const post = posts.find((item) => item.id === postId)
    if (!post || post.starred) return

    void (async () => {
      try {
        const response = await fetch('/api/tea/vote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ post_id: postId, vote: 1 }),
        })

        if (!response.ok) {
          sfx.teaWarning()
          setToast({ kind: 'error', message: 'Could not save your star.' })
          return
        }
        const body = await response.json() as { hot_score?: number }

        updatePost(postId, (entry) => ({
          ...entry,
          starred: true,
          starCount: typeof body.hot_score === 'number' ? body.hot_score : entry.starCount + 1,
          isFresh: false,
        }))

        pulseById(setStarPulse, postId, 320)
        sfx.teaReaction()
      } catch {
        sfx.teaWarning()
        setToast({ kind: 'error', message: 'Network error while starring post.' })
      }
    })()
  }

  const onEclipsePost = (postId: string) => {
    void (async () => {
      try {
        const response = await fetch('/api/tea/interact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ post_id: postId, action: 'eclipse' }),
        })

        if (!response.ok) {
          sfx.teaWarning()
          setToast({ kind: 'error', message: 'Could not update eclipse state.' })
          return
        }
        const body = await response.json() as { eclipse_count?: number; eclipsed?: boolean }

        updatePost(postId, (post) => ({
          ...post,
          eclipsed: body.eclipsed ?? post.eclipsed,
          eclipseCount: typeof body.eclipse_count === 'number' ? body.eclipse_count : post.eclipseCount,
          isFresh: false,
        }))

        pulseById(setEclipsePulse, postId, 320)
        sfx.teaWarning()
      } catch {
        sfx.teaWarning()
        setToast({ kind: 'error', message: 'Network error while updating eclipse.' })
      }
    })()
  }

  const onKnowPost = (postId: string) => {
    void (async () => {
      try {
        const response = await fetch('/api/tea/interact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ post_id: postId, action: 'know' }),
        })

        if (!response.ok) {
          sfx.teaWarning()
          setToast({ kind: 'error', message: 'Could not save know claim.' })
          return
        }
        const body = await response.json() as { know_count?: number; known?: boolean }

        updatePost(postId, (post) => ({
          ...post,
          knowCount: typeof body.know_count === 'number' ? body.know_count : post.knowCount + 1,
          isFresh: false,
        }))

        if (body.known) {
          pulseById(setKnowPulse, postId, 720)
          sfx.teaReaction()
        }
      } catch {
        sfx.teaWarning()
        setToast({ kind: 'error', message: 'Network error while saving know claim.' })
      }
    })()
  }

  const onReaction = (postId: string, tone: ReactionTone) => {
    void (async () => {
      try {
        const response = await fetch('/api/tea/interact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ post_id: postId, action: 'react', tone }),
        })

        if (!response.ok) {
          sfx.teaWarning()
          setToast({ kind: 'error', message: 'Could not save reaction.' })
          return
        }
        const body = await response.json() as { resonance?: ResonanceMap }

        updatePost(postId, (post) => ({
          ...post,
          resonance: body.resonance ?? post.resonance,
          isFresh: false,
        }))

        pulseByKey(setReactionPulse, `${postId}:${tone}`, 260)
        pulseByKey(setSegmentPulse, `${postId}:${tone}`, 420)
        sfx.teaReaction()
      } catch {
        sfx.teaWarning()
        setToast({ kind: 'error', message: 'Network error while saving reaction.' })
      }
    })()
  }

  const triggerNightlyEvent = () => {
    sfx.teaMilestone()
    setNightlyMode(true)
    setShootingStar(false)

    schedule(() => setShootingStar(true), 420)
    schedule(() => setShootingStar(false), 980)
    schedule(() => setNightlyMode(false), 3500)

    setConstellationReplayKey((prev) => prev + 1)
  }

  const openCompose = (mode: ComposeMode) => {
    sfx.teaComposeOpen()
    setComposeMode(mode)
    setComposeText('')
    setAnonGhost(true)
    setSelectedLocation(null)
    setLocationOpen(false)
    setComposeOpen(true)
  }

  const closeCompose = () => {
    sfx.teaComposeClose()
    setComposeOpen(false)
    setLocationOpen(false)
  }

  const submitPost = () => {
    const text = composeText.trim()
    if (!text) return
    const isAnonymous = composeMode === 'confession' ? true : anonGhost

    void (async () => {
      try {
        const response = await fetch('/api/tea/post', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: text,
            is_anonymous: isAnonymous,
          }),
        })

        if (!response.ok) {
          sfx.teaWarning()
          setToast({ kind: 'error', message: 'Could not publish your post.' })
          return
        }
        const created = await response.json() as {
          id: string
          content: string
          is_anonymous: boolean
        }

        setPressureWaveOn(true)

        const newPost: FeedPost = {
          id: created.id,
          type: created.is_anonymous ? 'confession' : 'gossip',
          location: selectedLocation ?? 'Campus signal',
          timeLabel: 'JUST NOW',
          text: created.content,
          starCount: 0,
          eclipseCount: 0,
          knowCount: 0,
          starred: false,
          eclipsed: false,
          resonance: { gold: 0, aqua: 0, rose: 0, lavender: 0, sage: 0 },
          isFresh: true,
        }

        setPosts((prev) => [newPost, ...prev])
        setEnteringPostId(created.id)
        setActiveTab('hot')
        closeCompose()
        sfx.teaPublish()
        setToast({ kind: 'success', message: 'Posted to Tea.' })

        schedule(() => setPressureWaveOn(false), 220)
        schedule(() => setEnteringPostId((prev) => (prev === created.id ? null : prev)), 420)
      } catch {
        sfx.teaWarning()
        setToast({ kind: 'error', message: 'Network error while publishing post.' })
      }
    })()
  }

  const tabButton = (tab: FeedTab, label: string) => (
    <button
      type="button"
      className={clsx(styles.feedTab, activeTab === tab && styles.feedTabActive)}
      onClick={() => {
        sfx.teaTabSelect(tab === 'hot' ? 740 : tab === 'confessions' ? 780 : tab === 'tea' ? 820 : 680)
        setActiveTab(tab)
      }}
    >
      {label}
    </button>
  )

  return (
    <main className={styles.page}>
      <div className={clsx(styles.bgAtmosphere, nightlyMode && styles.bgAtmosphereNightly)} />
      <div className={clsx(styles.shootingStar, shootingStar && styles.shootingStarFire)} />
      {toast ? (
        <div className={clsx(styles.toast, toast.kind === 'success' ? styles.toastSuccess : toast.kind === 'error' ? styles.toastError : styles.toastInfo)}>
          {toast.message}
        </div>
      ) : null}

      <div className={styles.appShell}>
        <AppTopBack className={styles.teaBackCta} onClick={() => sfx.legalNavigate()} />
        <header className={styles.teaHeader}>
          <div className={styles.teaHeaderInner}>
            <div className={styles.teaWordmark}>
              <em>tea</em>
              <span>- iitb</span>
            </div>
            <div className={styles.headerActions}>
              <button type="button" className={styles.iconBtn} aria-label="Search feed" onClick={() => sfx.teaTabSelect(760)}>
                <SearchIcon size={16} />
              </button>
              <button
                type="button"
                className={styles.iconBtn}
                aria-label="Trigger nightly event"
                onClick={triggerNightlyEvent}
              >
                <AiModeIcon size={16} />
              </button>
            </div>
          </div>

          <div className={styles.feedTabs}>
            {tabButton('hot', '* Hot')}
            {tabButton('confessions', 'Confessions')}
            {tabButton('tea', 'Tea')}
            {tabButton('quiet', 'Quiet')}
          </div>

          <div className={styles.headerComposeBar}>
            <button type="button" className={clsx(styles.headerComposeBtn, styles.composeConfession)} onClick={() => openCompose('confession')}>
              <AnonymousPostIcon size={12} />
              Confess
            </button>
            <button type="button" className={clsx(styles.headerComposeBtn, styles.composeGossip)} onClick={() => openCompose('gossip')}>
              <CommentThreadIcon size={12} />
              Spill Tea
            </button>
          </div>
        </header>

        <section className={styles.feed}>
          {activeTab === 'hot' ? (
            <>
              <div key={constellationReplayKey} className={clsx(styles.constellationTonight, styles.constellationAssembled)}>
                <div className={styles.ctEyebrow}>EDITORIAL AI</div>
                <h1 className={styles.ctTitle}>
                  The Constellation <em>Tonight</em>
                </h1>
                <p className={styles.ctSubtitle}>The three coordinates that defined IIT Bombay today.</p>
                <div className={styles.ctTimeline}>
                  <div className={styles.ctEntry}>
                    <div className={styles.ctDotCol}><span className={clsx(styles.ctDot, styles.dotGold)} /></div>
                    <div className={styles.ctEntryText}>"The H13 washing machine saga continues..."</div>
                  </div>
                  <div className={styles.ctEntry}>
                    <div className={styles.ctDotCol}><span className={clsx(styles.ctDot, styles.dotAqua)} /></div>
                    <div className={styles.ctEntryText}>"To the girl reading Kafka at Lakeside..."</div>
                  </div>
                  <div className={styles.ctEntry}>
                    <div className={styles.ctDotCol}><span className={clsx(styles.ctDot, styles.dotRose)} /></div>
                    <div className={styles.ctEntryText}>"MA 106 midsems humbled me."</div>
                  </div>
                </div>
              </div>

              <div className={styles.feedDivider}>Active signals</div>
              {activePosts.map((post) => (
                <article
                  key={post.id}
                  className={clsx(
                    styles.postCard,
                    post.type === 'confession' ? styles.confession : styles.gossip,
                    pressureWaveOn && styles.pressureIn,
                    enteringPostId === post.id && styles.postEntering,
                  )}
                >
                  <div
                    className={styles.eclipseShadow}
                    style={{ '--eclipse-pct': `${getEclipsePct(post)}%` } as CSSProperties & { '--eclipse-pct': string }}
                  />

                  <div className={styles.postHeader}>
                    <span className={clsx(styles.badge, post.type === 'confession' ? styles.badgeConfession : styles.badgeGossip)}>
                      {post.type === 'confession' ? <AnonymousPostIcon size={12} /> : <CommentThreadIcon size={12} />}
                      {post.type === 'confession' ? 'Confession' : 'Tea'}
                    </span>
                    <span className={styles.postLocation}>
                      <HostelNodeIcon size={11} />
                      {post.location}
                    </span>
                    <span className={styles.postTime}>{post.timeLabel}</span>
                  </div>

                  <div className={styles.postBody}>
                    <p className={styles.postText}>{post.text}</p>
                  </div>

                  <div className={styles.actionStrip}>
                    <div className={styles.pillGroup}>
                      <button
                        type="button"
                        className={clsx(styles.pillAction, styles.btnStar, post.starred && styles.starred, starPulse[post.id] && styles.fired)}
                        onClick={() => onStarPost(post.id)}
                      >
                        <HotScoreIcon size={14} />
                        <span key={`star-${post.id}-${post.starCount}`} className={clsx(styles.counterVal, styles.counterTick)}>
                          {post.starCount.toLocaleString()}
                        </span>
                      </button>

                      <div className={styles.pillDivider} />

                      <button
                        type="button"
                        className={clsx(styles.pillAction, styles.btnEclipse, post.eclipsed && styles.eclipsed, eclipsePulse[post.id] && styles.fired)}
                        onClick={() => onEclipsePost(post.id)}
                      >
                        <StudyAutoCloseIcon size={14} />
                      </button>
                    </div>

                    <button
                      type="button"
                      className={clsx(styles.pillKnow, post.knowCount >= 100 && styles.highCount, knowPulse[post.id] && styles.pulsing)}
                      onClick={() => onKnowPost(post.id)}
                    >
                      <span className={styles.knowPulseRing} />
                      <DistanceMarkerIcon size={14} />
                      <span key={`know-${post.id}-${post.knowCount}`} className={clsx(styles.counterVal, styles.counterTick)}>
                        {post.knowCount.toLocaleString()}
                      </span>
                      Claim to know
                    </button>
                  </div>

                  <div className={styles.resonanceRow}>
                    {RESONANCE_ORDER.map((tone) => (
                      <button
                        key={`${post.id}-${tone}`}
                        type="button"
                        aria-label={`React with ${tone}`}
                        className={clsx(styles.reactionBtn, reactionPulse[`${post.id}:${tone}`] && styles.reactionPulse)}
                        onClick={() => onReaction(post.id, tone)}
                      >
                        <span className={clsx(styles.reactionDot, styles[`tone${tone[0].toUpperCase()}${tone.slice(1)}` as keyof typeof styles])} />
                      </button>
                    ))}
                  </div>

                  <div className={styles.resonanceBar}>
                    {RESONANCE_ORDER.map((tone) => (
                      <div
                        key={`${post.id}-seg-${tone}`}
                        className={clsx(
                          styles.resSegment,
                          styles[`tone${tone[0].toUpperCase()}${tone.slice(1)}` as keyof typeof styles],
                          segmentPulse[`${post.id}:${tone}`] && styles.resWobble,
                        )}
                        style={{ width: `${post.resonance[tone]}%` }}
                      />
                    ))}
                  </div>
                </article>
              ))}

              {quietPosts.length > 0 ? <div className={styles.feedDivider}>Quiet - 48h+</div> : null}
              {quietPosts.map((post) => (
                <article
                  key={post.id}
                  className={clsx(
                    styles.postCard,
                    post.type === 'confession' ? styles.confession : styles.gossip,
                    pressureWaveOn && styles.pressureIn,
                    enteringPostId === post.id && styles.postEntering,
                  )}
                >
                  <div
                    className={styles.eclipseShadow}
                    style={{ '--eclipse-pct': `${getEclipsePct(post)}%` } as CSSProperties & { '--eclipse-pct': string }}
                  />

                  <div className={styles.postHeader}>
                    <span className={clsx(styles.badge, post.type === 'confession' ? styles.badgeConfession : styles.badgeGossip)}>
                      {post.type === 'confession' ? <AnonymousPostIcon size={12} /> : <CommentThreadIcon size={12} />}
                      {post.type === 'confession' ? 'Confession' : 'Tea'}
                    </span>
                    <span className={styles.postLocation}>
                      <HostelNodeIcon size={11} />
                      {post.location}
                    </span>
                    <span className={styles.postTime}>{post.timeLabel}</span>
                  </div>

                  <div className={styles.postBody}>
                    <p className={styles.postText}>{post.text}</p>
                  </div>

                  <div className={styles.actionStrip}>
                    <div className={styles.pillGroup}>
                      <button
                        type="button"
                        className={clsx(styles.pillAction, styles.btnStar, post.starred && styles.starred, starPulse[post.id] && styles.fired)}
                        onClick={() => onStarPost(post.id)}
                      >
                        <HotScoreIcon size={14} />
                        <span key={`star-${post.id}-${post.starCount}`} className={clsx(styles.counterVal, styles.counterTick)}>
                          {post.starCount.toLocaleString()}
                        </span>
                      </button>

                      <div className={styles.pillDivider} />

                      <button
                        type="button"
                        className={clsx(styles.pillAction, styles.btnEclipse, post.eclipsed && styles.eclipsed, eclipsePulse[post.id] && styles.fired)}
                        onClick={() => onEclipsePost(post.id)}
                      >
                        <StudyAutoCloseIcon size={14} />
                      </button>
                    </div>

                    <button
                      type="button"
                      className={clsx(styles.pillKnow, post.knowCount >= 100 && styles.highCount, knowPulse[post.id] && styles.pulsing)}
                      onClick={() => onKnowPost(post.id)}
                    >
                      <span className={styles.knowPulseRing} />
                      <DistanceMarkerIcon size={14} />
                      <span key={`know-${post.id}-${post.knowCount}`} className={clsx(styles.counterVal, styles.counterTick)}>
                        {post.knowCount.toLocaleString()}
                      </span>
                      Claim to know
                    </button>
                  </div>

                  <div className={styles.resonanceRow}>
                    {RESONANCE_ORDER.map((tone) => (
                      <button
                        key={`${post.id}-${tone}`}
                        type="button"
                        aria-label={`React with ${tone}`}
                        className={clsx(styles.reactionBtn, reactionPulse[`${post.id}:${tone}`] && styles.reactionPulse)}
                        onClick={() => onReaction(post.id, tone)}
                      >
                        <span className={clsx(styles.reactionDot, styles[`tone${tone[0].toUpperCase()}${tone.slice(1)}` as keyof typeof styles])} />
                      </button>
                    ))}
                  </div>

                  <div className={styles.resonanceBar}>
                    {RESONANCE_ORDER.map((tone) => (
                      <div
                        key={`${post.id}-seg-${tone}`}
                        className={clsx(
                          styles.resSegment,
                          styles[`tone${tone[0].toUpperCase()}${tone.slice(1)}` as keyof typeof styles],
                          segmentPulse[`${post.id}:${tone}`] && styles.resWobble,
                        )}
                        style={{ width: `${post.resonance[tone]}%` }}
                      />
                    ))}
                  </div>
                </article>
              ))}
            </>
          ) : (
            <>
              <div className={styles.feedDivider}>{activeTab === 'confessions' ? 'Confessions' : activeTab === 'tea' ? 'Tea signals' : 'Quiet thread'}</div>
              {tabPosts.map((post) => (
                <article
                  key={post.id}
                  className={clsx(
                    styles.postCard,
                    post.type === 'confession' ? styles.confession : styles.gossip,
                    pressureWaveOn && styles.pressureIn,
                    enteringPostId === post.id && styles.postEntering,
                  )}
                >
                  <div
                    className={styles.eclipseShadow}
                    style={{ '--eclipse-pct': `${getEclipsePct(post)}%` } as CSSProperties & { '--eclipse-pct': string }}
                  />

                  <div className={styles.postHeader}>
                    <span className={clsx(styles.badge, post.type === 'confession' ? styles.badgeConfession : styles.badgeGossip)}>
                      {post.type === 'confession' ? <AnonymousPostIcon size={12} /> : <CommentThreadIcon size={12} />}
                      {post.type === 'confession' ? 'Confession' : 'Tea'}
                    </span>
                    <span className={styles.postLocation}>
                      <HostelNodeIcon size={11} />
                      {post.location}
                    </span>
                    <span className={styles.postTime}>{post.timeLabel}</span>
                  </div>

                  <div className={styles.postBody}>
                    <p className={styles.postText}>{post.text}</p>
                  </div>

                  <div className={styles.actionStrip}>
                    <div className={styles.pillGroup}>
                      <button
                        type="button"
                        className={clsx(styles.pillAction, styles.btnStar, post.starred && styles.starred, starPulse[post.id] && styles.fired)}
                        onClick={() => onStarPost(post.id)}
                      >
                        <HotScoreIcon size={14} />
                        <span key={`star-${post.id}-${post.starCount}`} className={clsx(styles.counterVal, styles.counterTick)}>
                          {post.starCount.toLocaleString()}
                        </span>
                      </button>

                      <div className={styles.pillDivider} />

                      <button
                        type="button"
                        className={clsx(styles.pillAction, styles.btnEclipse, post.eclipsed && styles.eclipsed, eclipsePulse[post.id] && styles.fired)}
                        onClick={() => onEclipsePost(post.id)}
                      >
                        <StudyAutoCloseIcon size={14} />
                      </button>
                    </div>

                    <button
                      type="button"
                      className={clsx(styles.pillKnow, post.knowCount >= 100 && styles.highCount, knowPulse[post.id] && styles.pulsing)}
                      onClick={() => onKnowPost(post.id)}
                    >
                      <span className={styles.knowPulseRing} />
                      <DistanceMarkerIcon size={14} />
                      <span key={`know-${post.id}-${post.knowCount}`} className={clsx(styles.counterVal, styles.counterTick)}>
                        {post.knowCount.toLocaleString()}
                      </span>
                      Claim to know
                    </button>
                  </div>

                  <div className={styles.resonanceRow}>
                    {RESONANCE_ORDER.map((tone) => (
                      <button
                        key={`${post.id}-${tone}`}
                        type="button"
                        aria-label={`React with ${tone}`}
                        className={clsx(styles.reactionBtn, reactionPulse[`${post.id}:${tone}`] && styles.reactionPulse)}
                        onClick={() => onReaction(post.id, tone)}
                      >
                        <span className={clsx(styles.reactionDot, styles[`tone${tone[0].toUpperCase()}${tone.slice(1)}` as keyof typeof styles])} />
                      </button>
                    ))}
                  </div>

                  <div className={styles.resonanceBar}>
                    {RESONANCE_ORDER.map((tone) => (
                      <div
                        key={`${post.id}-seg-${tone}`}
                        className={clsx(
                          styles.resSegment,
                          styles[`tone${tone[0].toUpperCase()}${tone.slice(1)}` as keyof typeof styles],
                          segmentPulse[`${post.id}:${tone}`] && styles.resWobble,
                        )}
                        style={{ width: `${post.resonance[tone]}%` }}
                      />
                    ))}
                  </div>
                </article>
              ))}

              {tabPosts.length === 0 ? (
                <div className={styles.emptyState}>
                  <p>No posts in this slice yet.</p>
                </div>
              ) : null}
            </>
          )}
        </section>
      </div>

      <div
        className={clsx(styles.composeOverlay, composeOpen && styles.composeOpen)}
        onWheel={onComposeWheel}
        onTouchStart={onComposeTouchStart}
        onTouchMove={onComposeTouchMove}
        onTouchEnd={() => { composeTouchYRef.current = null }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeCompose()
        }}
      >
        <div
          className={clsx(styles.composeSheet, composeMode === 'confession' ? styles.composeConfessionMode : styles.composeGossipMode)}
          style={{ '--compose-lift': `${composeLift}px` } as CSSProperties & { '--compose-lift': string }}
        >
          <div className={styles.sheetHandle} />

          <div className={styles.sheetModeTabs}>
            <button
              type="button"
              className={clsx(styles.sheetModeTab, composeMode === 'gossip' && styles.sheetModeTabActive, composeMode === 'gossip' && styles.sheetModeTabGossip)}
              onClick={() => { sfx.teaTabSelect(820); setComposeMode('gossip') }}
            >
              <span className={styles.tabIcon}><CommentThreadIcon size={10} /></span>
              GOSSIP
            </button>
            <button
              type="button"
              className={clsx(styles.sheetModeTab, composeMode === 'confession' && styles.sheetModeTabActive, composeMode === 'confession' && styles.sheetModeTabConfession)}
              onClick={() => { sfx.teaTabSelect(760); setComposeMode('confession') }}
            >
              <span className={styles.tabIcon}><AnonymousPostIcon size={10} /></span>
              CONFESSION
            </button>
          </div>

          <textarea
            ref={composeTextRef}
            value={composeText}
            onChange={(event) => setComposeText(event.target.value.slice(0, 280))}
            className={styles.composeTextarea}
            maxLength={280}
            placeholder={
              composeMode === 'confession'
                ? 'Something you have been carrying that the campus should hear...'
                : 'Something you witnessed, overheard, or decoded in the field...'
            }
          />

          <div className={styles.composeMetaRow}>
            <div className={clsx(styles.charCounter, charRemaining < 30 ? styles.charLimit : charRemaining < 60 ? styles.charWarn : null)}>
              {charRemaining}
            </div>
            <button
              type="button"
              className={clsx(styles.anonToggle, anonGhost && styles.anonToggleOn)}
            onClick={() => { sfx.teaTabSelect(700); setAnonGhost((prev) => !prev) }}
            >
              <span className={styles.toggleTrack}><span className={styles.toggleThumb} /></span>
              Broadcast as ghost
            </button>
          </div>

          <div className={styles.composeFooter}>
            <div className={styles.locationSelector} ref={locationWrapRef}>
              <button type="button" className={styles.locationTrigger} onClick={() => { locationOpen ? sfx.teaComposeClose() : sfx.teaComposeOpen(); setLocationOpen((prev) => !prev) }}>
                <HostelNodeIcon size={12} />
                <span>{selectedLocation ?? 'Select Location'}</span>
              </button>

              <div className={clsx(styles.locationDropdown, locationOpen && styles.locationDropdownOpen)}>
                {LOCATION_OPTIONS.map((location) => (
                  <button
                    type="button"
                    key={location}
                    className={styles.locationOption}
                    onClick={() => {
                      sfx.teaTabSelect(780)
                      setSelectedLocation(location)
                      setLocationOpen(false)
                    }}
                  >
                    {location}
                  </button>
                ))}
              </div>
            </div>

            <button type="button" className={styles.transmitBtn} disabled={!composeText.trim()} onClick={submitPost}>
              TRANSMIT
              <OpenArrowIcon size={14} active tone="dark" />
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
