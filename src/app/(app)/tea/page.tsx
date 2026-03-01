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
import styles from './tea-feed.module.css'

type FeedTab = 'hot' | 'confessions' | 'tea' | 'quiet'
type PostType = 'confession' | 'gossip'
type ComposeMode = 'confession' | 'gossip'
type ReactionTone = 'gold' | 'aqua' | 'rose' | 'lavender' | 'sage'

type ResonanceMap = Record<ReactionTone, number>

type FeedPost = {
  id: number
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

const INITIAL_POSTS: FeedPost[] = [
  {
    id: 1,
    type: 'confession',
    location: 'Lakeside',
    timeLabel: '2H AGO',
    text: 'I keep booking the study room in RM just hoping you walk past the glass. You did today. You wore the green sweater.',
    starCount: 143,
    eclipseCount: 0,
    knowCount: 5,
    starred: false,
    eclipsed: false,
    resonance: { gold: 42, aqua: 18, rose: 25, lavender: 10, sage: 5 },
    isFresh: false,
  },
  {
    id: 2,
    type: 'gossip',
    location: 'Main Gate',
    timeLabel: '5H AGO',
    text: "Someone from a club I will not name was doing the director-office walk down Main Street. We all know you are just dodging your prof.",
    starCount: 192,
    eclipseCount: 356,
    knowCount: 203,
    starred: false,
    eclipsed: false,
    resonance: { gold: 0, aqua: 50, rose: 0, lavender: 30, sage: 20 },
    isFresh: false,
  },
  {
    id: 3,
    type: 'confession',
    location: 'Library - 3am',
    timeLabel: '8H AGO',
    text: "I pretended to understand Fourier transforms for two years. I finally looked it up last week. It is beautiful. I owe Fourier an apology.",
    starCount: 441,
    eclipseCount: 49,
    knowCount: 12,
    starred: false,
    eclipsed: false,
    resonance: { gold: 55, aqua: 0, rose: 0, lavender: 28, sage: 17 },
    isFresh: false,
  },
  {
    id: 4,
    type: 'gossip',
    location: 'LT2',
    timeLabel: '2D AGO',
    text: 'Someone put the placement brochure on the Chaos Theory lecture slides. Nobody noticed for 20 minutes. Peak IITB.',
    starCount: 66,
    eclipseCount: 6,
    knowCount: 4,
    starred: false,
    eclipsed: false,
    resonance: { gold: 0, aqua: 40, rose: 0, lavender: 0, sage: 60 },
    isFresh: false,
  },
]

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
  const [activeTab, setActiveTab] = useState<FeedTab>('hot')
  const [posts, setPosts] = useState<FeedPost[]>(INITIAL_POSTS)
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

  const [starPulse, setStarPulse] = useState<Record<number, boolean>>({})
  const [eclipsePulse, setEclipsePulse] = useState<Record<number, boolean>>({})
  const [knowPulse, setKnowPulse] = useState<Record<number, boolean>>({})
  const [reactionPulse, setReactionPulse] = useState<Record<string, boolean>>({})
  const [segmentPulse, setSegmentPulse] = useState<Record<string, boolean>>({})
  const [enteringPostId, setEnteringPostId] = useState<number | null>(null)
  const [pressureWaveOn, setPressureWaveOn] = useState(false)

  const nextIdRef = useRef(5)
  const composeTextRef = useRef<HTMLTextAreaElement>(null)
  const locationWrapRef = useRef<HTMLDivElement>(null)
  const composeTouchYRef = useRef<number | null>(null)
  const timeoutIdsRef = useRef<number[]>([])

  const schedule = useCallback((fn: () => void, delayMs: number) => {
    const timeoutId = window.setTimeout(fn, delayMs)
    timeoutIdsRef.current.push(timeoutId)
  }, [])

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
    (setter: Dispatch<SetStateAction<Record<number, boolean>>>, id: number, duration = 360) => {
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

  const updatePost = useCallback((id: number, updater: (post: FeedPost) => FeedPost) => {
    setPosts((prev) => prev.map((post) => (post.id === id ? updater(post) : post)))
  }, [])

  const onStarPost = (postId: number) => {
    updatePost(postId, (post) => {
      const starred = !post.starred
      const starCount = Math.max(0, post.starCount + (starred ? 1 : -1))
      const eclipseCount = starred && post.eclipsed ? Math.max(0, post.eclipseCount - 1) : post.eclipseCount

      return {
        ...post,
        starred,
        starCount,
        eclipseCount,
        isFresh: false,
      }
    })

    pulseById(setStarPulse, postId, 320)
  }

  const onEclipsePost = (postId: number) => {
    updatePost(postId, (post) => {
      const eclipsed = !post.eclipsed
      const eclipseCount = Math.max(0, post.eclipseCount + (eclipsed ? 1 : -1))

      return {
        ...post,
        eclipsed,
        eclipseCount,
        isFresh: false,
      }
    })

    pulseById(setEclipsePulse, postId, 320)
  }

  const onKnowPost = (postId: number) => {
    updatePost(postId, (post) => ({
      ...post,
      knowCount: post.knowCount + 1,
      isFresh: false,
    }))

    pulseById(setKnowPulse, postId, 720)
  }

  const onReaction = (postId: number, tone: ReactionTone) => {
    updatePost(postId, (post) => {
      const nextResonance = normalizeResonance({
        ...post.resonance,
        [tone]: post.resonance[tone] + 15,
      })

      return {
        ...post,
        resonance: nextResonance,
        isFresh: false,
      }
    })

    pulseByKey(setReactionPulse, `${postId}:${tone}`, 260)
    pulseByKey(setSegmentPulse, `${postId}:${tone}`, 420)
  }

  const triggerNightlyEvent = () => {
    setNightlyMode(true)
    setShootingStar(false)

    schedule(() => setShootingStar(true), 420)
    schedule(() => setShootingStar(false), 980)
    schedule(() => setNightlyMode(false), 3500)

    setConstellationReplayKey((prev) => prev + 1)
  }

  const openCompose = (mode: ComposeMode) => {
    setComposeMode(mode)
    setComposeText('')
    setAnonGhost(true)
    setSelectedLocation(null)
    setLocationOpen(false)
    setComposeOpen(true)
  }

  const closeCompose = () => {
    setComposeOpen(false)
    setLocationOpen(false)
  }

  const submitPost = () => {
    const text = composeText.trim()
    if (!text) return

    const id = nextIdRef.current
    nextIdRef.current += 1

    setPressureWaveOn(true)

    const newPost: FeedPost = {
      id,
      type: composeMode,
      location: selectedLocation ?? 'Nowhere in particular',
      timeLabel: 'JUST NOW',
      text,
      starCount: 0,
      eclipseCount: 0,
      knowCount: 0,
      starred: false,
      eclipsed: false,
      resonance: { gold: 0, aqua: 0, rose: 0, lavender: 0, sage: 0 },
      isFresh: true,
    }

    setPosts((prev) => [newPost, ...prev])
    setEnteringPostId(id)
    setActiveTab('hot')
    closeCompose()

    schedule(() => setPressureWaveOn(false), 220)
    schedule(() => setEnteringPostId((prev) => (prev === id ? null : prev)), 420)
  }

  const tabButton = (tab: FeedTab, label: string) => (
    <button
      type="button"
      className={clsx(styles.feedTab, activeTab === tab && styles.feedTabActive)}
      onClick={() => setActiveTab(tab)}
    >
      {label}
    </button>
  )

  return (
    <main className={styles.page}>
      <div className={clsx(styles.bgAtmosphere, nightlyMode && styles.bgAtmosphereNightly)} />
      <div className={clsx(styles.shootingStar, shootingStar && styles.shootingStarFire)} />

      <div className={styles.appShell}>
        <AppTopBack className={styles.teaBackCta} />
        <header className={styles.teaHeader}>
          <div className={styles.teaHeaderInner}>
            <div className={styles.teaWordmark}>
              <em>tea</em>
              <span>- iitb</span>
            </div>
            <div className={styles.headerActions}>
              <button type="button" className={styles.iconBtn} aria-label="Search feed">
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
                      {post.type === 'confession' ? 'CONFESSION' : 'TEA'}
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
                      CLAIM TO KNOW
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
                      {post.type === 'confession' ? 'CONFESSION' : 'TEA'}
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
                      CLAIM TO KNOW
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
                      {post.type === 'confession' ? 'CONFESSION' : 'TEA'}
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
                      CLAIM TO KNOW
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
              onClick={() => setComposeMode('gossip')}
            >
              <span className={styles.tabIcon}><CommentThreadIcon size={10} /></span>
              GOSSIP
            </button>
            <button
              type="button"
              className={clsx(styles.sheetModeTab, composeMode === 'confession' && styles.sheetModeTabActive, composeMode === 'confession' && styles.sheetModeTabConfession)}
              onClick={() => setComposeMode('confession')}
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
              onClick={() => setAnonGhost((prev) => !prev)}
            >
              <span className={styles.toggleTrack}><span className={styles.toggleThumb} /></span>
              Broadcast as ghost
            </button>
          </div>

          <div className={styles.composeFooter}>
            <div className={styles.locationSelector} ref={locationWrapRef}>
              <button type="button" className={styles.locationTrigger} onClick={() => setLocationOpen((prev) => !prev)}>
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
