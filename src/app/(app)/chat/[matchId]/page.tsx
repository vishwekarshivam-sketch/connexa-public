'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type UIEvent } from 'react'
import clsx from 'clsx'
import { createClient } from '@/lib/supabase/client'
import { useParams, useRouter } from 'next/navigation'
import { BackIcon, AvatarOrbIcon } from '@/components/icons'
import styles from './chat-detail.module.css'
import {
  MOOD_ORBS,
  NOVA_GLYPHS,
  type ChatSignalType,
  chatPoolName,
  chatPoolSubtitle,
  compatLabelForPool,
  defaultMoodForPool,
  formatLocalTime,
  moodColor,
  visualPoolForMatchPool,
  type ChatMessageV2,
  type ChatParticipantProfile,
  type MatchPool,
  type MatchStatus,
  type MoodOrb,
  type NovaGlyph,
  type VisualPool,
} from '@/lib/chat'
import { computeCompatibility } from '@/lib/chat/compat'
import { type OptimisticStatus } from '@/lib/pool-b'
import { TYPING_TTL_MS, buildConstellationStars, isNightShift, typingAlive, withTypingExpiry } from '@/lib/chat/presence'
import {
  isSessionExpiringSoon,
  remainingSessionSeconds,
  type StudyCheckpoint,
  type StudyCheckpointState,
  type StudyPresence,
  type StudyPresenceState,
  type StudySession,
} from '@/lib/study'

type MessageRow = {
  id: number
  match_id: string
  sender_id: string
  content: string
  signal_type: ChatSignalType | null
  signal_meta: Record<string, unknown> | null
  created_at: string
  mood: MoodOrb | null
  is_whisper: boolean
  whisper_expires_at: string | null
  seen_at: string | null
  message_reactions?: Array<{
    id: number
    message_id: number
    user_id: string
    glyph: NovaGlyph
    created_at: string
  }> | null
}

type LocalMessage = ChatMessageV2 & {
  localStatus?: OptimisticStatus
}

type StudyBundle = {
  session: StudySession | null
  checkpoints: StudyCheckpoint[]
  presence: StudyPresence[]
  error?: string
}

const CLOSE_REASONS = [
  'No response',
  'Not compatible',
  'Different expectations',
  'Personal reasons',
  'Safety concern',
] as const

const SIGNAL_TYPES = ['message', 'doubt', 'resource'] as const

const PRESENCE_STATES: StudyPresenceState[] = ['focusing', 'break', 'available']
const CHECKPOINT_STATES: StudyCheckpointState[] = ['on_track', 'stuck', 'break']
const CHAT_DETAIL_LOADING_COPY = 'Opening the channel…'

function signalPillLabel(type: (typeof SIGNAL_TYPES)[number]) {
  if (type === 'message') return 'message'
  if (type === 'doubt') return 'doubt'
  return 'resource'
}

function sessionConstellationForCount(count: number) {
  if (count >= 10) return { opacity: 0.7, width: 1.0, dots: 2 }
  if (count >= 6) return { opacity: 0.5, width: 0.8, dots: 1 }
  if (count >= 3) return { opacity: 0.3, width: 0.6, dots: 0 }
  return { opacity: 0.1, width: 0.4, dots: 0 }
}

function normalizeMessage(row: MessageRow): ChatMessageV2 {
  return {
    id: row.id,
    match_id: row.match_id,
    sender_id: row.sender_id,
    content: row.content,
    signal_type: row.signal_type || 'message',
    signal_meta: (row.signal_meta && typeof row.signal_meta === 'object') ? row.signal_meta : {},
    created_at: row.created_at,
    mood: row.mood,
    is_whisper: row.is_whisper,
    whisper_expires_at: row.whisper_expires_at,
    seen_at: row.seen_at,
    reactions: (row.message_reactions || []).map((reaction) => ({
      id: reaction.id,
      message_id: reaction.message_id,
      user_id: reaction.user_id,
      glyph: reaction.glyph,
      created_at: reaction.created_at,
    })),
  }
}

function dedupeById(messages: LocalMessage[]): LocalMessage[] {
  const byId = new Map<number, LocalMessage>()
  for (const message of messages) byId.set(message.id, message)
  return Array.from(byId.values()).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
}

function shouldDropLocalPending(local: LocalMessage, server: ChatMessageV2[]) {
  if (local.id >= 0 || local.localStatus !== 'pending') return false
  const localTs = new Date(local.created_at).getTime()
  return server.some((msg) => {
    if (msg.sender_id !== local.sender_id) return false
    if (msg.content !== local.content) return false
    if (msg.signal_type !== local.signal_type) return false
    return Math.abs(new Date(msg.created_at).getTime() - localTs) < 30000
  })
}

function mergeServerWithLocal(serverMessages: ChatMessageV2[], prevMessages: LocalMessage[]): LocalMessage[] {
  const localOnly = prevMessages.filter((msg) => msg.id < 0 && !shouldDropLocalPending(msg, serverMessages))
  return dedupeById([...(serverMessages as LocalMessage[]), ...localOnly])
}

function normalizeProfile(row: Partial<ChatParticipantProfile> | undefined, fallbackId = ''): ChatParticipantProfile {
  return {
    id: row?.id || fallbackId,
    name: row?.name || null,
    photos: Array.isArray(row?.photos) ? row.photos : null,
    department: row?.department || null,
    year: row?.year || null,
    hostel: row?.hostel || null,
    interests: Array.isArray(row?.interests) ? row.interests : null,
  }
}

function buildReactionMeta(reactions: ChatMessageV2['reactions'], currentUser: string) {
  const counts = new Map<NovaGlyph, number>()
  let mine: NovaGlyph | null = null

  for (const reaction of reactions) {
    counts.set(reaction.glyph, (counts.get(reaction.glyph) || 0) + 1)
    if (reaction.user_id === currentUser) mine = reaction.glyph
  }

  return Array.from(counts.entries()).map(([glyph, count]) => ({
    glyph,
    count,
    mine: mine === glyph,
  }))
}

function formatCountdown(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.max(0, seconds % 60)
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function checkpointLabel(state: StudyCheckpointState): string {
  if (state === 'on_track') return 'On Track'
  if (state === 'stuck') return 'Stuck'
  return 'Break'
}

function presenceLabel(state: StudyPresenceState): string {
  if (state === 'focusing') return 'Focusing'
  if (state === 'break') return 'Break'
  return 'Available'
}

function asSummary(input: Record<string, unknown> | null | undefined) {
  const summary = input || {}
  return {
    minutes: Number(summary.minutes_focused || 0),
    checkpoints: Number(summary.checkpoint_count || 0),
  }
}

export default function ChatPage() {
  const params = useParams()
  const matchId = params.matchId as string
  const router = useRouter()
  const supabase = createClient()

  const bottomRef = useRef<HTMLDivElement | null>(null)
  const feedRef = useRef<HTMLDivElement | null>(null)
  const longPressRef = useRef<number | null>(null)
  const activityTimerRef = useRef<number | null>(null)
  const typingPingRef = useRef(0)
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const seenRef = useRef<Set<number>>(new Set())
  const scrollTopRef = useRef(0)
  const autoScrollRef = useRef(true)
  const latestMessageKeyRef = useRef('')
  const studyActivityRef = useRef<number>(Date.now())
  const studyHeartbeatRef = useRef<number>(0)
  // Anti-spam: track last send timestamp (min 500ms between sends)
  const lastSentRef = useRef<number>(0)
  // Idempotency: keyed per optimistic message so retries reuse the same key
  const idempotencyKeysRef = useRef<Map<number, string>>(new Map())
  // Debounce: realtime fetchMessages coalesces rapid-fire events
  const fetchDebounceRef = useRef<number | null>(null)

  const [messages, setMessages] = useState<LocalMessage[]>([])
  const [input, setInput] = useState('')
  const [currentUser, setCurrentUser] = useState('')
  const [otherProfile, setOtherProfile] = useState<ChatParticipantProfile | null>(null)
  const [myProfile, setMyProfile] = useState<ChatParticipantProfile | null>(null)
  const [matchPool, setMatchPool] = useState<MatchPool>('B')
  const [matchStatus, setMatchStatus] = useState<MatchStatus>('active')
  const [closedReason, setClosedReason] = useState('')
  const [selectedCloseReason, setSelectedCloseReason] = useState<(typeof CLOSE_REASONS)[number]>(CLOSE_REASONS[0])
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [whisperEnabled, setWhisperEnabled] = useState(false)
  const [selectedMood, setSelectedMood] = useState<MoodOrb>('warm')
  const [signalType, setSignalType] = useState<(typeof SIGNAL_TYPES)[number]>(() => {
    if (typeof window === 'undefined') return 'message'
    const saved = localStorage.getItem('cx-signal-type')
    return (SIGNAL_TYPES as readonly string[]).includes(saved ?? '') ? (saved as (typeof SIGNAL_TYPES)[number]) : 'message'
  })
  const [remoteTypingUntil, setRemoteTypingUntil] = useState(0)
  const [clockTick, setClockTick] = useState(0)
  const [orbitalActive, setOrbitalActive] = useState(false)
  const [ribbonCollapsed, setRibbonCollapsed] = useState(false)
  const [ignitedIds, setIgnitedIds] = useState<number[]>([])
  const [reactionTarget, setReactionTarget] = useState<{ messageId: number; x: number; y: number } | null>(null)

  const [studySession, setStudySession] = useState<StudySession | null>(null)
  const [studyCheckpoints, setStudyCheckpoints] = useState<StudyCheckpoint[]>([])
  const [studyPresence, setStudyPresence] = useState<StudyPresence[]>([])
  const [studyTopic, setStudyTopic] = useState('')
  const [studyMinutes, setStudyMinutes] = useState(50)
  const [studyBusy, setStudyBusy] = useState(false)
  const [scratchpadDraft, setScratchpadDraft] = useState('')
  const [scratchpadSaving, setScratchpadSaving] = useState(false)
  const [rematchLoading, setRematchLoading] = useState(false)
  const [lobbyTopic, setLobbyTopic] = useState('')
  const [lobbyState, setLobbyState] = useState<{ active: number; queued: number; state: 'active' | 'queued' | 'left' | null } | null>(null)
  const [sessionsCount, setSessionsCount] = useState(0)
  const [newSignalsCount, setNewSignalsCount] = useState(0)
  const [showJumpToBottom, setShowJumpToBottom] = useState(false)

  const visualPool = useMemo<VisualPool>(() => visualPoolForMatchPool(matchPool), [matchPool])
  const isNight = useMemo(() => isNightShift(), [clockTick])

  const syncStudySession = useCallback(async () => {
    if (matchPool !== 'B') return
    const res = await fetch(`/api/study/session?matchId=${encodeURIComponent(matchId)}`, { cache: 'no-store' })
    if (!res.ok) return
    const data = (await res.json()) as StudyBundle
    setStudySession(data.session || null)
    setStudyCheckpoints(data.checkpoints || [])
    setStudyPresence(data.presence || [])
  }, [matchId, matchPool])

  const postStudySession = useCallback(
    async (action: string, payload: Record<string, unknown> = {}) => {
      const res = await fetch('/api/study/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, matchId, ...payload }),
      })

      const data = (await res.json()) as StudyBundle & { error?: string }
      if (!res.ok) {
        setNotice(data.error || 'Could not complete study action.')
        return { ok: false, data }
      }

      setStudySession(data.session || null)
      setStudyCheckpoints(data.checkpoints || [])
      setStudyPresence(data.presence || [])
      studyActivityRef.current = Date.now()
      return { ok: true, data }
    },
    [matchId],
  )

  const registerActivity = useCallback(() => {
    setOrbitalActive(false)
    if (activityTimerRef.current) window.clearTimeout(activityTimerRef.current)
    activityTimerRef.current = window.setTimeout(() => setOrbitalActive(true), 4000)

    studyActivityRef.current = Date.now()

    if (studySession?.status === 'active' && Date.now() - studyHeartbeatRef.current > 25000) {
      studyHeartbeatRef.current = Date.now()
      void postStudySession('heartbeat', { sessionId: studySession.id })
    }
  }, [postStudySession, studySession?.id, studySession?.status])

  const fetchMessages = useCallback(async () => {
    const { data } = await supabase
      .from('messages')
      .select('id, match_id, sender_id, content, signal_type, signal_meta, created_at, mood, is_whisper, whisper_expires_at, seen_at, message_reactions(id, message_id, user_id, glyph, created_at)')
      .eq('match_id', matchId)
      .order('created_at', { ascending: true })

    const normalized = ((data || []) as MessageRow[]).map(normalizeMessage)
    setMessages((prev) => mergeServerWithLocal(normalized, prev))
  }, [matchId, supabase])

  // Debounced version — coalesces rapid-fire realtime events into a single fetch
  const debouncedFetchMessages = useCallback(() => {
    if (fetchDebounceRef.current) window.clearTimeout(fetchDebounceRef.current)
    fetchDebounceRef.current = window.setTimeout(() => {
      void fetchMessages()
      fetchDebounceRef.current = null
    }, 120)
  }, [fetchMessages])

  useEffect(() => {
    registerActivity()
    return () => {
      if (activityTimerRef.current) window.clearTimeout(activityTimerRef.current)
      if (longPressRef.current) window.clearTimeout(longPressRef.current)
      if (fetchDebounceRef.current) window.clearTimeout(fetchDebounceRef.current)
    }
  }, [registerActivity])

  useEffect(() => {
    const onPoolChange = (event: Event) => {
      const next = (event as CustomEvent<MatchPool>).detail
      if (next !== 'A' && next !== 'B') return
      if (!loading && next !== matchPool) {
        router.replace('/chat')
      }
    }

    window.addEventListener('connexa:pool-change', onPoolChange as EventListener)
    return () => window.removeEventListener('connexa:pool-change', onPoolChange as EventListener)
  }, [loading, matchPool, router])

  useEffect(() => {
    async function load() {
      try {
        setLoadError(null)
        const { data: authData } = await supabase.auth.getUser()
        const user = authData.user
        if (!user) {
          router.push('/login')
          return
        }

        setCurrentUser(user.id)

        const { data: match } = await supabase
          .from('matches')
          .select('user1, user2, pool, status, closed_reason')
          .eq('id', matchId)
          .maybeSingle()

        if (!match) {
          router.replace('/chat?notice=missing-match')
          return
        }

        const threadPool = (match.pool || 'B') as MatchPool
        const localPool = window.localStorage.getItem('connexa_active_pool')
        const resolvedPool: MatchPool = localPool === 'A' || localPool === 'B' ? localPool : 'A'
        if (threadPool !== resolvedPool) {
          router.replace('/chat?notice=missing-match')
          return
        }

        const otherId = match.user1 === user.id ? match.user2 : match.user1
        setMatchPool(threadPool)
        setMatchStatus((match.status || 'active') as MatchStatus)
        setClosedReason(match.closed_reason || '')

        const [{ data: profiles }, { data: existingMessages }] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, name, photos, department, year, hostel, interests')
          .in('id', [user.id, otherId]),
        supabase
          .from('messages')
          .select('id, match_id, sender_id, content, signal_type, signal_meta, created_at, mood, is_whisper, whisper_expires_at, seen_at, message_reactions(id, message_id, user_id, glyph, created_at)')
          .eq('match_id', matchId)
          .order('created_at', { ascending: true }),
      ])

        const profileRows = (profiles || []) as Partial<ChatParticipantProfile>[]
        setMyProfile(normalizeProfile(profileRows.find((row) => row.id === user.id), user.id))
        setOtherProfile(normalizeProfile(profileRows.find((row) => row.id === otherId), otherId))
        setMessages((prev) => mergeServerWithLocal(((existingMessages || []) as MessageRow[]).map(normalizeMessage), prev))

        if (threadPool === 'B') {
          const { count } = await supabase
            .from('study_pool_sessions')
            .select('id', { count: 'exact', head: true })
            .eq('match_id', matchId)
            .in('status', ['active', 'closed'])
          setSessionsCount(count || 0)
        } else {
          setSessionsCount(0)
        }

        setLoading(false)
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : 'Could not load this chat right now.')
        setLoading(false)
      }
    }

    void load()
  }, [matchId, router, supabase])

  useEffect(() => {
    if (!currentUser || !matchId) return

    void fetch('/api/notifications/chat-open', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matchId }),
    }).catch(() => null)
  }, [currentUser, matchId])

  useEffect(() => {
    const channel = supabase
      .channel(`chat-v2-${matchId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `match_id=eq.${matchId}` }, () => {
        debouncedFetchMessages()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reactions' }, () => {
        debouncedFetchMessages()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'study_pool_sessions', filter: `match_id=eq.${matchId}` }, () => {
        void syncStudySession()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'study_session_presence', filter: `match_id=eq.${matchId}` }, () => {
        void syncStudySession()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'study_session_checkpoints' }, () => {
        if (matchPool === 'B') void syncStudySession()
      })
      .on('broadcast', { event: 'typing' }, ({ payload }: { payload: unknown }) => {
        const typed = payload as { matchId?: string; userId?: string }
        if (!typed.matchId || typed.matchId !== matchId) return
        if (!typed.userId || typed.userId === currentUser) return
        setRemoteTypingUntil(withTypingExpiry(TYPING_TTL_MS))
      })
      .subscribe()

    channelRef.current = channel

    return () => {
      supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [currentUser, debouncedFetchMessages, fetchMessages, matchId, matchPool, supabase, syncStudySession])

  useEffect(() => {
    if (matchPool !== 'B') return
    void syncStudySession()

    const interval = window.setInterval(() => {
      void syncStudySession()
    }, 20000)

    return () => window.clearInterval(interval)
  }, [matchPool, syncStudySession])

  useEffect(() => {
    const timer = window.setInterval(() => setClockTick((tick) => tick + 1), 500)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (loading || messages.length === 0) return
    const latest = messages[messages.length - 1]
    if (!latest) return

    const latestKey = `${latest.id}-${latest.created_at}`
    if (!latestMessageKeyRef.current) {
      latestMessageKeyRef.current = latestKey
      return
    }

    if (latestMessageKeyRef.current === latestKey) return
    const shouldAutoScroll = autoScrollRef.current || latest.sender_id === currentUser || latest.localStatus === 'pending'
    latestMessageKeyRef.current = latestKey

    if (shouldAutoScroll) {
      window.requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }))
      setShowJumpToBottom(false)
      setNewSignalsCount(0)
      return
    }

    setShowJumpToBottom(true)
    setNewSignalsCount((count) => count + 1)
  }, [currentUser, loading, messages])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3000)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (!currentUser || messages.length === 0) return

    const unseen = messages
      .filter((msg) => msg.id > 0 && msg.sender_id !== currentUser && !msg.seen_at)
      .map((msg) => msg.id)

    if (unseen.length === 0) return

    const seenAt = new Date().toISOString()
    setMessages((prev) => prev.map((msg) => (unseen.includes(msg.id) ? { ...msg, seen_at: seenAt } : msg)))
    void supabase.from('messages').update({ seen_at: seenAt }).in('id', unseen)
  }, [currentUser, messages, supabase])

  useEffect(() => {
    const nextSeen = new Set<number>()
    const newlyRead: number[] = []

    for (const msg of messages) {
      if (msg.sender_id !== currentUser || !msg.seen_at) continue
      nextSeen.add(msg.id)
      if (!seenRef.current.has(msg.id)) newlyRead.push(msg.id)
    }

    seenRef.current = nextSeen
    if (newlyRead.length === 0) return

    setIgnitedIds((prev) => [...new Set([...prev, ...newlyRead])])

    const timeout = window.setTimeout(() => {
      setIgnitedIds((prev) => prev.filter((id) => !newlyRead.includes(id)))
    }, 700)

    return () => window.clearTimeout(timeout)
  }, [currentUser, messages])

  useEffect(() => {
    setSelectedMood(defaultMoodForPool(visualPool))
  }, [visualPool])

  useEffect(() => {
    if (!studySession) {
      setScratchpadDraft('')
      return
    }
    setScratchpadDraft(studySession.scratchpad || '')
  }, [studySession])

  useEffect(() => {
    if (matchPool !== 'B' || studySession?.status !== 'active') return

    const interval = window.setInterval(() => {
      const idleMs = Date.now() - studyActivityRef.current
      if (idleMs < 10 * 60 * 1000) return
      if (studySession.drift_nudge_at) return
      void postStudySession('drift_nudge', { sessionId: studySession.id })
      setNotice('Orbital drift detected. Send a quick pulse to re-align this session.')
    }, 30000)

    return () => window.clearInterval(interval)
  }, [matchPool, postStudySession, studySession?.drift_nudge_at, studySession?.id, studySession?.status])

  const showTyping = typingAlive(remoteTypingUntil)
  const stars = useMemo(() => buildConstellationStars(matchId), [matchId])

  const latestRemoteMood = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const msg = messages[i]
      if (msg.sender_id !== currentUser && msg.mood) return msg.mood
    }
    return null
  }, [messages, currentUser])

  const compatibility = useMemo(() => {
    return computeCompatibility({
      messages,
      currentUserId: currentUser,
      myInterests: myProfile?.interests || [],
      otherInterests: otherProfile?.interests || [],
    })
  }, [currentUser, messages, myProfile?.interests, otherProfile?.interests])

  const sharedInterests = useMemo(() => {
    const mine = new Set((myProfile?.interests || []).map((item) => item.toLowerCase().trim()))
    const theirs = new Set((otherProfile?.interests || []).map((item) => item.toLowerCase().trim()))
    return [...mine].filter((interest) => theirs.has(interest)).slice(0, 3)
  }, [myProfile?.interests, otherProfile?.interests])

  const headerMeta = useMemo(() => {
    if (!otherProfile) return 'Signal · IIT Bombay'
    if (visualPool === 'corridor') return `${otherProfile.hostel || 'Hostel'} · ${otherProfile.year || 'Wing'} · Online`
    return `${otherProfile.department || 'Constellation'} · ${otherProfile.year || 'IIT Bombay'}`
  }, [otherProfile, visualPool])

  const sessionConstellation = useMemo(() => sessionConstellationForCount(sessionsCount), [sessionsCount])

  const pinnedRibbon = Boolean(notice) || matchPool === 'A'

  const remainingSeconds = useMemo(
    () => remainingSessionSeconds(studySession?.auto_close_at || null),
    [clockTick, studySession?.auto_close_at],
  )

  const expiringSoon = useMemo(
    () => isSessionExpiringSoon(studySession?.auto_close_at || null, 5),
    [clockTick, studySession?.auto_close_at],
  )

  const myPresence = useMemo(() => {
    return studyPresence.find((item) => item.user_id === currentUser)?.presence_state || 'available'
  }, [currentUser, studyPresence])

  const peerPresence = useMemo(() => {
    return studyPresence.find((item) => item.user_id !== currentUser)?.presence_state || null
  }, [currentUser, studyPresence])

  const checkpointSummary = useMemo(() => {
    const mine = studyCheckpoints.filter((item) => item.user_id === currentUser)
    const latest = mine[0]
    return { count: mine.length, latest }
  }, [currentUser, studyCheckpoints])

  const latestSummary = useMemo(() => asSummary(studySession?.close_summary), [studySession?.close_summary])

  const triggerTypingPing = useCallback(() => {
    const now = Date.now()
    if (!channelRef.current || !currentUser || now - typingPingRef.current < 1200) return

    typingPingRef.current = now
    void channelRef.current.send({
      type: 'broadcast',
      event: 'typing',
      payload: {
        matchId,
        userId: currentUser,
        at: now,
      },
    })
  }, [currentUser, matchId])

  async function sendMessage() {
    const content = input.trim()
    if (!content || !currentUser || sending) return

    // Anti-spam: enforce minimum 500ms between sends
    const now = Date.now()
    if (now - lastSentRef.current < 500) return
    lastSentRef.current = now

    if (matchPool === 'A' && matchStatus === 'closed') {
      setNotice('Constellation chat is closed. Wait for next weekend cycle.')
      return
    }

    if (peerPresence === 'focusing' && matchPool === 'B') {
      setNotice('Partner is in Eclipse Focus. Sending as a quiet signal.')
    }

    registerActivity()
    setSending(true)
    setInput('')

    const nextSignalType: ChatSignalType = signalType
    let signalMeta: Record<string, unknown> = {}
    if (nextSignalType === 'doubt') {
      signalMeta = { resolved: false }
    } else if (nextSignalType === 'resource') {
      const urlMatch = content.match(/https?:\/\/\S+/i)
      if (!urlMatch) {
        setSending(false)
        setInput(content)
        setNotice('Resource mode requires at least one valid URL.')
        return
      }
      try {
        const parsed = new URL(urlMatch[0])
        signalMeta = { url: parsed.toString(), domain: parsed.hostname }
      } catch {
        setSending(false)
        setInput(content)
        setNotice('Resource URL is invalid. Please check and retry.')
        return
      }
    }

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(8)

    const tempId = -Date.now()
    const idempotencyKey = crypto.randomUUID()
    idempotencyKeysRef.current.set(tempId, idempotencyKey)
    const whisperExpiresAt = whisperEnabled ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : null

    const optimistic: LocalMessage = {
      id: tempId,
      match_id: matchId,
      sender_id: currentUser,
      content,
      signal_type: nextSignalType,
      signal_meta: signalMeta,
      created_at: new Date().toISOString(),
      mood: selectedMood,
      is_whisper: whisperEnabled,
      whisper_expires_at: whisperExpiresAt,
      seen_at: null,
      reactions: [],
      localStatus: 'pending',
    }

    setMessages((prev) => [...prev, optimistic])

    const { data: inserted, error } = await supabase
      .from('messages')
      .insert({
        match_id: matchId,
        sender_id: currentUser,
        content,
        signal_type: nextSignalType,
        signal_meta: signalMeta,
        mood: selectedMood,
        is_whisper: whisperEnabled,
        whisper_expires_at: whisperExpiresAt,
        idempotency_key: idempotencyKey,
      })
      .select('id, match_id, sender_id, content, signal_type, signal_meta, created_at, mood, is_whisper, whisper_expires_at, seen_at, message_reactions(id, message_id, user_id, glyph, created_at)')
      .single()

    if (error || !inserted) {
      setMessages((prev) => prev.map((msg) => (msg.id === tempId ? { ...msg, localStatus: 'failed' } : msg)))
      setNotice('Message failed. Tap retry.')
      setSending(false)
      return
    }

    idempotencyKeysRef.current.delete(tempId)
    setMessages((prev) => dedupeById(prev.map((msg) => (msg.id === tempId ? normalizeMessage(inserted as MessageRow) : msg))))
    setSending(false)
  }

  async function retryMessage(tempMessageId: number) {
    const failedMessage = messages.find((msg) => msg.id === tempMessageId && msg.localStatus === 'failed')
    if (!failedMessage) return

    // Reuse the same idempotency key — if the original insert succeeded but the
    // response was lost, the DB will return a 23505 unique-violation which we
    // treat as success by fetching the existing row.
    const existingKey = idempotencyKeysRef.current.get(tempMessageId)
    const retryKey = existingKey ?? crypto.randomUUID()
    if (!existingKey) idempotencyKeysRef.current.set(tempMessageId, retryKey)

    setMessages((prev) => prev.map((msg) => (msg.id === tempMessageId ? { ...msg, localStatus: 'pending' } : msg)))

    const { data: inserted, error } = await supabase
      .from('messages')
      .insert({
        match_id: matchId,
        sender_id: failedMessage.sender_id,
        content: failedMessage.content,
        signal_type: failedMessage.signal_type,
        signal_meta: failedMessage.signal_meta,
        mood: failedMessage.mood,
        is_whisper: failedMessage.is_whisper,
        whisper_expires_at: failedMessage.whisper_expires_at,
        idempotency_key: retryKey,
      })
      .select('id, match_id, sender_id, content, signal_type, signal_meta, created_at, mood, is_whisper, whisper_expires_at, seen_at, message_reactions(id, message_id, user_id, glyph, created_at)')
      .single()

    if (error || !inserted) {
      // 23505 = unique_violation: original insert already landed, fetch it
      if ((error as { code?: string })?.code === '23505') {
        void fetchMessages()
        idempotencyKeysRef.current.delete(tempMessageId)
        setMessages((prev) => prev.filter((msg) => msg.id !== tempMessageId))
        return
      }
      setMessages((prev) => prev.map((msg) => (msg.id === tempMessageId ? { ...msg, localStatus: 'failed' } : msg)))
      setNotice('Retry failed. Check network and try again.')
      return
    }

    idempotencyKeysRef.current.delete(tempMessageId)
    setMessages((prev) => dedupeById(prev.map((msg) => (msg.id === tempMessageId ? normalizeMessage(inserted as MessageRow) : msg))))
  }

  async function closePoolAConversation() {
    if (matchPool !== 'A' || matchStatus === 'closed') return

    const { data, error } = await supabase.rpc('close_pool_a_match', {
      p_match_id: matchId,
      p_reason: selectedCloseReason,
    })

    if (error || !data) {
      setNotice('Could not close this chat. Please try again.')
      return
    }

    setMatchStatus('closed')
    setClosedReason(selectedCloseReason)
    setNotice('Conversation closed with reason. No-ghosting policy respected.')
  }

  async function reactToMessage(messageId: number, glyph: NovaGlyph) {
    if (!currentUser) return
    setReactionTarget(null)

    const { error } = await supabase
      .from('message_reactions')
      .upsert(
        {
          message_id: messageId,
          user_id: currentUser,
          glyph,
        },
        {
          onConflict: 'message_id,user_id',
        },
      )

    if (error) {
      setNotice('Could not add reaction.')
      return
    }

    await fetchMessages()
  }

  async function startStudySession() {
    const topic = studyTopic.trim()
    if (topic.length < 3) {
      setNotice('Add a study topic first.')
      return
    }

    setStudyBusy(true)
    await postStudySession('propose_start', { topic, minutes: studyMinutes })
    setStudyBusy(false)
  }

  async function respondToStudyProposal(accept: boolean) {
    if (!studySession) return
    setStudyBusy(true)
    await postStudySession(accept ? 'accept_start' : 'decline_start', { sessionId: studySession.id })
    setStudyBusy(false)
  }

  async function requestExtend(minutes = 25) {
    if (!studySession) return
    setStudyBusy(true)
    await postStudySession('request_extend', { sessionId: studySession.id, minutes })
    setStudyBusy(false)
  }

  async function confirmExtend() {
    if (!studySession) return
    setStudyBusy(true)
    await postStudySession('confirm_extend', { sessionId: studySession.id })
    setStudyBusy(false)
  }

  async function closeStudySession(reason = 'manual_close') {
    if (!studySession) return
    setStudyBusy(true)
    await postStudySession('close', { sessionId: studySession.id, reason })
    setStudyBusy(false)
  }

  async function saveScratchpad() {
    if (!studySession) return
    setScratchpadSaving(true)
    await postStudySession('update_scratchpad', { sessionId: studySession.id, scratchpad: scratchpadDraft })
    setScratchpadSaving(false)
  }

  async function pushCheckpoint(state: StudyCheckpointState) {
    if (!studySession) return
    const res = await fetch('/api/study/checkpoint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: studySession.id, state }),
    })

    const data = (await res.json()) as { checkpoints?: StudyCheckpoint[]; error?: string }
    if (!res.ok) {
      setNotice(data.error || 'Could not save checkpoint.')
      return
    }

    setStudyCheckpoints(data.checkpoints || [])
    studyActivityRef.current = Date.now()
  }

  async function pushPresence(state: StudyPresenceState) {
    const res = await fetch('/api/study/presence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matchId, state }),
    })

    const data = (await res.json()) as { presence?: StudyPresence[]; error?: string }
    if (!res.ok) {
      setNotice(data.error || 'Could not update focus state.')
      return
    }

    setStudyPresence(data.presence || [])
    studyActivityRef.current = Date.now()
  }

  async function createRematch() {
    if (!studySession) return
    setRematchLoading(true)
    const res = await fetch('/api/study/rematch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: studySession.id }),
    })

    const data = (await res.json()) as { rematch?: { scheduled_for?: string }; error?: string }
    if (!res.ok) {
      setNotice(data.error || 'Could not schedule rematch.')
      setRematchLoading(false)
      return
    }

    const scheduled = data.rematch?.scheduled_for ? new Date(data.rematch.scheduled_for) : null
    setNotice(scheduled ? `Rematch set for ${scheduled.toLocaleString()}` : 'Rematch scheduled.')
    setRematchLoading(false)
  }

  async function joinLobby() {
    const topic = lobbyTopic.trim() || studySession?.topic || ''
    if (!topic) {
      setNotice('Enter a topic to join a lobby.')
      return
    }

    const res = await fetch('/api/study/lobby/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, capacity: 8 }),
    })

    const data = (await res.json()) as {
      membership?: { state?: 'active' | 'queued' | 'left' }
      active_count?: number
      queued_count?: number
      error?: string
    }

    if (!res.ok) {
      setNotice(data.error || 'Could not join lobby.')
      return
    }

    setLobbyState({
      state: data.membership?.state || null,
      active: data.active_count || 0,
      queued: data.queued_count || 0,
    })
  }

  async function leaveLobby() {
    const list = await fetch(`/api/study/lobby/join?topic=${encodeURIComponent(lobbyTopic || studySession?.topic || '')}`, {
      cache: 'no-store',
    })
    const data = (await list.json()) as { lobbies?: Array<{ id: string }> }
    const lobbyId = data.lobbies?.[0]?.id
    if (!lobbyId) return

    const res = await fetch('/api/study/lobby/leave', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lobbyId }),
    })

    const payload = (await res.json()) as { active_count?: number; queued_count?: number }
    setLobbyState({ state: 'left', active: payload.active_count || 0, queued: payload.queued_count || 0 })
  }

  function handleFeedScroll(event: UIEvent<HTMLDivElement>) {
    const node = event.currentTarget
    const top = node.scrollTop
    const prevTop = scrollTopRef.current
    scrollTopRef.current = top

    registerActivity()

    const distanceToBottom = node.scrollHeight - (node.scrollTop + node.clientHeight)
    const nearBottom = distanceToBottom < 84
    autoScrollRef.current = nearBottom
    if (nearBottom) {
      setShowJumpToBottom(false)
      setNewSignalsCount(0)
    }

    if (top <= 20) {
      setRibbonCollapsed(false)
      return
    }

    if (top < prevTop - 3) setRibbonCollapsed(true)
    if (top > prevTop + 6) setRibbonCollapsed(false)
  }

  function beginLongPress(messageId: number, x: number, y: number) {
    if (longPressRef.current) window.clearTimeout(longPressRef.current)
    longPressRef.current = window.setTimeout(() => {
      setReactionTarget({ messageId, x, y })
    }, 380)
  }

  function clearLongPress() {
    if (!longPressRef.current) return
    window.clearTimeout(longPressRef.current)
    longPressRef.current = null
  }

  function jumpToBottom() {
    autoScrollRef.current = true
    setShowJumpToBottom(false)
    setNewSignalsCount(0)
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  if (loading) {
    return (
      <div className={styles.loaderShell}>
        <p className={styles.loaderText}>{CHAT_DETAIL_LOADING_COPY}</p>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className={styles.shell}>
        <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 20 }}>
          <div style={{ maxWidth: 420, width: '100%', textAlign: 'center' }}>
            <p style={{ margin: 0, fontWeight: 700 }}>Could not load this thread</p>
            <p style={{ margin: '8px 0 16px', opacity: 0.85, fontSize: 13 }}>{loadError}</p>
            <button onClick={() => router.replace('/chat?notice=load-failed')} className={styles.backBtn}>
              <BackIcon size={14} /> Back to chats
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={clsx(styles.shell, visualPool === 'corridor' ? styles.corridor : styles.constellation, isNight && styles.nightShift)}
      data-pool={visualPool}
    >
      <div className={styles.frame}>
        <header className={styles.headerZone}>
          <button onClick={() => router.push('/chat')} className={styles.backBtn}>
            <BackIcon size={12} /> Back
          </button>

          <div className={styles.avatar}>
            {otherProfile?.photos?.[0]
              ? <img src={otherProfile.photos[0]} alt={`${otherProfile?.name || 'User'} avatar`} className={styles.avatarImage} />
              : <AvatarOrbIcon size={22} />}
            <span className={styles.statusRing} />
            <span className={styles.moodPulse} style={{ background: moodColor(latestRemoteMood) }} />
          </div>

          <div className={styles.headerCopy}>
            <h1>{otherProfile?.name || 'Chat'}</h1>
            <p>{headerMeta}</p>
          </div>

          <div className={styles.headerConstellation} aria-label={`Session depth ${sessionsCount}`}>
            <span className={styles.constellDotLeft} />
            <span
              className={styles.constellLine}
              style={{ opacity: sessionConstellation.opacity, height: `${sessionConstellation.width}px` }}
            />
            {sessionConstellation.dots >= 1 ? <span className={styles.constellMidDot} /> : null}
            {sessionConstellation.dots >= 2 ? <span className={styles.constellMidDotTwo} /> : null}
            <span className={styles.constellDotRight} />
          </div>

          <div className={styles.headerActions}>
            <button type="button" className={styles.headerActionBtn}>{visualPool === 'corridor' ? '☎' : '✦'}</button>
            <button type="button" className={styles.headerActionBtn}>⋯</button>
          </div>
        </header>

        <div className={styles.compatBar}>
          <span className={styles.compatLabel}>{compatLabelForPool(visualPool)}</span>
          <div className={styles.compatTrack}>
            <span className={styles.compatFill} style={{ width: `${compatibility.score}%` }} />
          </div>
          <span className={styles.compatScore}>{compatibility.score}%</span>
        </div>

        <section className={clsx(styles.ribbonZone, !pinnedRibbon && ribbonCollapsed && styles.ribbonCollapsed)}>
          {notice ? (
            <p className={styles.ribbonNotice}>{notice}</p>
          ) : matchPool === 'A' ? (
            <div className={styles.policyWrap}>
              {matchStatus === 'active' ? (
                <>
                  <span className={styles.ribbonTag}>Constellation policy</span>
                  <p className={styles.ribbonCopy}>Strict no-ghosting policy: close with a reason before opening a new Constellation chat.</p>
                  <div className={styles.policyRow}>
                    <select
                      value={selectedCloseReason}
                      onChange={(event) => setSelectedCloseReason(event.target.value as (typeof CLOSE_REASONS)[number])}
                      className={styles.policySelect}
                    >
                      {CLOSE_REASONS.map((reason) => (
                        <option key={reason} value={reason}>{reason}</option>
                      ))}
                    </select>
                    <button type="button" onClick={closePoolAConversation} className={styles.policyBtn}>Close</button>
                  </div>
                </>
              ) : (
                <>
                  <span className={styles.ribbonTag}>Constellation closed</span>
                  <p className={styles.ribbonCopy}>This thread is closed{closedReason ? ` · Reason: ${closedReason}` : ''}.</p>
                </>
              )}
            </div>
          ) : (
            <div className={styles.ribbonContent}>
              <span className={styles.ribbonTag}>{chatPoolName(matchPool)} · {chatPoolSubtitle(matchPool)}</span>
              <p className={styles.ribbonCopy}>
                {sharedInterests.length > 0
                  ? `Shared signals: ${sharedInterests.join(' · ')}`
                  : 'Keep the rhythm. The strip responds to reciprocity, timing, and mood alignment.'}
              </p>

              <div className={styles.studyPanel}>
                {studySession?.status === 'active' ? (
                  <div className={styles.studyCard}>
                    <div className={styles.studyRowTop}>
                      <span className={styles.studyState}>Session Live</span>
                      <span className={styles.studyTimer}>{formatCountdown(remainingSeconds)}</span>
                    </div>
                    <p className={styles.studyTopic}>{studySession.topic}</p>

                    <div className={styles.studyPresenceRow}>
                      {PRESENCE_STATES.map((state) => (
                        <button
                          key={state}
                          type="button"
                          className={clsx(styles.studyChip, myPresence === state && styles.studyChipActive)}
                          onClick={() => {
                            void pushPresence(state)
                            registerActivity()
                          }}
                        >
                          {presenceLabel(state)}
                        </button>
                      ))}
                      <span className={styles.studyPeerState}>
                        Peer: {peerPresence ? presenceLabel(peerPresence) : 'Unknown'}
                      </span>
                    </div>

                    <div className={styles.studyCheckpointRow}>
                      {CHECKPOINT_STATES.map((state) => (
                        <button
                          key={state}
                          type="button"
                          className={styles.studyActionBtn}
                          onClick={() => {
                            void pushCheckpoint(state)
                            registerActivity()
                          }}
                        >
                          {checkpointLabel(state)}
                        </button>
                      ))}
                      <span className={styles.studyStats}>
                        Pulsars: {checkpointSummary.count}{checkpointSummary.latest ? ` · ${checkpointLabel(checkpointSummary.latest.state)}` : ''}
                      </span>
                    </div>

                    {expiringSoon && (
                      <div className={styles.studyAlertRow}>
                        {studySession.extend_requested_by && studySession.extend_requested_by !== currentUser ? (
                          <button type="button" className={styles.studyActionBtn} onClick={() => void confirmExtend()} disabled={studyBusy}>
                            Confirm Extend
                          </button>
                        ) : studySession.extend_requested_by ? (
                          <span className={styles.studyStats}>Waiting for partner confirmation…</span>
                        ) : (
                          <button type="button" className={styles.studyActionBtn} onClick={() => void requestExtend(25)} disabled={studyBusy}>
                            Request +25m
                          </button>
                        )}
                        <button type="button" className={styles.studyActionBtn} onClick={() => void closeStudySession()} disabled={studyBusy}>
                          Close
                        </button>
                      </div>
                    )}

                    <div className={styles.studyScratchpad}>
                      <textarea
                        value={scratchpadDraft}
                        onChange={(event) => {
                          setScratchpadDraft(event.target.value.slice(0, 500))
                          registerActivity()
                        }}
                        className={styles.studyScratchpadInput}
                        rows={3}
                        placeholder="Constellation scratchpad (max 500 chars)"
                      />
                      <div className={styles.studyScratchpadFoot}>
                        <span className={styles.studyStats}>{scratchpadDraft.length}/500</span>
                        <button type="button" className={styles.studyActionBtn} onClick={() => void saveScratchpad()} disabled={scratchpadSaving}>
                          {scratchpadSaving ? 'Saving…' : 'Save Notes'}
                        </button>
                      </div>
                    </div>

                    <div className={styles.studyLobbyRow}>
                      <input
                        value={lobbyTopic}
                        onChange={(event) => setLobbyTopic(event.target.value)}
                        className={styles.studyLobbyInput}
                        placeholder={studySession.topic || 'Topic lobby'}
                      />
                      <button type="button" className={styles.studyActionBtn} onClick={() => void joinLobby()}>
                        Join Lobby
                      </button>
                      {lobbyState?.state && lobbyState.state !== 'left' && (
                        <button type="button" className={styles.studyActionBtn} onClick={() => void leaveLobby()}>
                          Leave
                        </button>
                      )}
                    </div>
                    {lobbyState && (
                      <p className={styles.studyStats}>Lobby: {lobbyState.state || 'none'} · {lobbyState.active} active · {lobbyState.queued} queued</p>
                    )}
                  </div>
                ) : studySession?.status === 'proposed' ? (
                  <div className={styles.studyCard}>
                    <div className={styles.studyRowTop}>
                      <span className={styles.studyState}>Session Proposal</span>
                      <span className={styles.studyStats}>{studySession.planned_minutes}m</span>
                    </div>
                    <p className={styles.studyTopic}>{studySession.topic}</p>

                    {studySession.proposed_by === currentUser ? (
                      <div className={styles.studyAlertRow}>
                        <span className={styles.studyStats}>Waiting for partner to accept.</span>
                        <button type="button" className={styles.studyActionBtn} onClick={() => void closeStudySession('proposal_withdrawn')}>
                          Withdraw
                        </button>
                      </div>
                    ) : (
                      <div className={styles.studyAlertRow}>
                        <button type="button" className={styles.studyActionBtn} onClick={() => void respondToStudyProposal(true)} disabled={studyBusy}>
                          Accept
                        </button>
                        <button type="button" className={styles.studyActionBtn} onClick={() => void respondToStudyProposal(false)} disabled={studyBusy}>
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                ) : studySession?.status === 'closed' && latestSummary.minutes + latestSummary.checkpoints > 0 ? (
                  <div className={styles.studyCard}>
                    <div className={styles.studyRowTop}>
                      <span className={styles.studyState}>Supernova Recap</span>
                      <span className={styles.studyStats}>{studySession.closed_reason || 'closed'}</span>
                    </div>
                    <p className={styles.studyStats}>
                      {latestSummary.minutes} min focused · {latestSummary.checkpoints} checkpoints
                    </p>
                    <div className={styles.studyAlertRow}>
                      <button type="button" className={styles.studyActionBtn} onClick={() => void createRematch()} disabled={rematchLoading}>
                        {rematchLoading ? 'Scheduling…' : 'Same Orbit Tomorrow'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className={styles.studyCard}>
                    <div className={styles.studyRowTop}>
                      <span className={styles.studyState}>Session Ignition</span>
                      <span className={styles.studyStats}>Text-first</span>
                    </div>
                    <div className={styles.studyStartRow}>
                      <input
                        className={styles.studyTopicInput}
                        value={studyTopic}
                        onChange={(event) => setStudyTopic(event.target.value.slice(0, 120))}
                        placeholder="Topic (e.g. Thermodynamics Problem Set 2)"
                      />
                      <select
                        className={styles.studyMinutesSelect}
                        value={studyMinutes}
                        onChange={(event) => setStudyMinutes(Number(event.target.value))}
                      >
                        {[25, 50, 75, 90].map((mins) => (
                          <option key={mins} value={mins}>{mins}m</option>
                        ))}
                      </select>
                      <button type="button" className={styles.studyActionBtn} onClick={() => void startStudySession()} disabled={studyBusy}>
                        {studyBusy ? '…' : 'Ignite'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        <main ref={feedRef} className={styles.feedZone} onScroll={handleFeedScroll} onPointerDown={registerActivity}>
          {visualPool === 'corridor' ? (
            <div className={styles.corridorAmbient} aria-hidden="true" />
          ) : (
            <div className={styles.starfield} aria-hidden="true">
              {stars.map((star, index) => (
                <span
                  key={`${star.x}-${star.y}-${index}`}
                  className={styles.star}
                  style={{
                    left: `${star.x}%`,
                    top: `${star.y}%`,
                    width: `${star.size}px`,
                    height: `${star.size}px`,
                    animationDuration: `${star.twinkleSec}s`,
                    opacity: star.baseOpacity,
                  }}
                />
              ))}
            </div>
          )}

          {messages.length === 0 ? (
            <div className={styles.emptyState}>
              <p className={styles.emptyTitle}>Say hi</p>
              <p className={styles.emptyCopy}>Start the conversation and keep the signal alive.</p>
            </div>
          ) : (
            <div className={styles.messageList}>
              {messages.map((msg, index) => {
                const isMe = msg.sender_id === currentUser
                const reactionMeta = buildReactionMeta(msg.reactions, currentUser)

                if (msg.signal_type === 'system') {
                  return (
                    <div key={msg.id} className={styles.signalSystemRow}>
                      <p className={styles.signalSystemText}>{msg.content}</p>
                    </div>
                  )
                }

                if (msg.signal_type === 'session_log') {
                  return (
                    <div key={msg.id} className={styles.signalChapter}>
                      <span className={styles.signalChapterLine} />
                      <span className={styles.signalChapterText}>{msg.content}</span>
                      <span className={styles.signalChapterLine} />
                    </div>
                  )
                }

                return (
                  <div key={msg.id} className={clsx(styles.signalRow, isMe ? styles.signalMine : styles.signalThem)}>
                    {!isMe && <div className={styles.signalAvatar}>{otherProfile?.name?.slice(0, 1) || '•'}</div>}

                    <div className={styles.signalWrap}>
                      <div
                        className={clsx(
                          styles.signalCard,
                          msg.signal_type === 'doubt' && styles.signalDoubt,
                          msg.signal_type === 'resource' && styles.signalResource,
                          msg.signal_type === 'message' && isMe && styles.signalMessageMine,
                          msg.signal_type === 'message' && !isMe && styles.signalMessageThem,
                          msg.localStatus === 'pending' && styles.signalPending,
                          msg.localStatus === 'failed' && styles.signalFailed,
                          msg.is_whisper && styles.whisper,
                          orbitalActive && styles.orbitalActive,
                        )}
                        style={{
                          ['--phase' as string]: `${index * 0.4}s`,
                          ['--mood-color' as string]: moodColor(msg.mood),
                        }}
                        onContextMenu={(event) => {
                          event.preventDefault()
                          setReactionTarget({ messageId: msg.id, x: event.clientX, y: event.clientY })
                        }}
                        onPointerDown={(event) => beginLongPress(msg.id, event.clientX, event.clientY)}
                        onPointerUp={clearLongPress}
                        onPointerLeave={clearLongPress}
                      >
                        <span className={styles.signalShine} />
                        {msg.signal_type === 'doubt' ? <span className={styles.signalTypeTag}>📌 doubt</span> : null}
                        {msg.signal_type === 'resource' ? <span className={styles.signalTypeTag}>↗ resource</span> : null}
                        <p>{msg.content}</p>
                        {msg.localStatus === 'pending' ? <span className={styles.signalPendingTag}>Sending…</span> : null}
                        {msg.is_whisper && <span className={styles.whisperTag}>Whisper · 24h</span>}
                        {msg.signal_type === 'doubt' && msg.signal_meta?.resolved ? (
                          <span className={styles.signalResolved}>Resolved</span>
                        ) : null}
                        {reactionMeta.length > 0 && (
                          <div className={styles.reactionRow}>
                            {reactionMeta.map((item) => (
                              <span key={item.glyph} className={clsx(styles.reactionChip, item.mine && styles.reactionMine)}>
                                {item.glyph} {item.count}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className={styles.signalMetaLine}>
                        <span>{formatLocalTime(msg.created_at)}</span>
                        {msg.localStatus === 'failed' ? (
                          <button type="button" className={styles.retryBtn} onClick={() => void retryMessage(msg.id)}>
                            Retry
                          </button>
                        ) : null}
                        {isMe && msg.seen_at && (
                          <span className={clsx(styles.readReceipt, ignitedIds.includes(msg.id) && styles.readIgnite)}>
                            {visualPool === 'corridor' ? '✦' : '✦✦'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </main>

        {showJumpToBottom ? (
          <button type="button" className={styles.jumpToBottomBtn} onClick={jumpToBottom}>
            {newSignalsCount > 1 ? `${newSignalsCount} new signals` : 'New signal'} ↓
          </button>
        ) : null}

        <div className={clsx(styles.typingZone, showTyping ? styles.typingVisible : styles.typingHidden)}>
          {showTyping && (
            <div className={styles.typingRow}>
              <div className={styles.signalAvatar}>{otherProfile?.name?.slice(0, 1) || '•'}</div>
              {visualPool === 'corridor' ? (
                <div className={styles.typingDots}>
                  <span className={styles.typingDot} />
                  <span className={styles.typingDot} />
                  <span className={styles.typingDot} />
                </div>
              ) : (
                <div className={styles.signalPulse}>
                  <span className={styles.signalBar} />
                  <span className={styles.signalBar} />
                  <span className={styles.signalBar} />
                  <span className={styles.signalBar} />
                  <span className={styles.signalBar} />
                </div>
              )}
            </div>
          )}
        </div>

        <form
          className={styles.composerZone}
          onSubmit={(event) => {
            event.preventDefault()
            void sendMessage()
          }}
        >
          <div className={styles.composerExtras}>
            <div className={styles.signalTypeRow}>
              {SIGNAL_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setSignalType(type)
                    localStorage.setItem('cx-signal-type', type)
                    registerActivity()
                  }}
                  className={clsx(styles.signalTypePill, signalType === type && styles.signalTypePillActive)}
                >
                  {signalPillLabel(type)}
                </button>
              ))}
            </div>

            <div className={styles.orbRow}>
              {MOOD_ORBS.map((mood) => (
                <button
                  key={mood}
                  type="button"
                  className={clsx(styles.moodOrb, selectedMood === mood && styles.moodActive)}
                  data-mood={mood}
                  onClick={() => {
                    setSelectedMood(mood)
                    registerActivity()
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              className={clsx(styles.whisperToggle, whisperEnabled && styles.whisperActive)}
              onClick={() => {
                setWhisperEnabled((enabled) => !enabled)
                registerActivity()
              }}
            >
              Whisper: {whisperEnabled ? 'On' : 'Off'}
            </button>
          </div>

          <div className={styles.composerRow}>
            <div className={styles.actionBtns}>
              <button type="button" className={styles.actionBtn} aria-label="Voice note">🎙</button>
              <button type="button" className={styles.actionBtn} aria-label="Attach">📎</button>
            </div>

            <textarea
              value={input}
              onChange={(event) => {
                const next = event.target.value
                setInput(next)
                registerActivity()
                if (next.trim()) triggerTypingPing()

                const node = event.target
                node.style.height = '0px'
                node.style.height = `${Math.min(node.scrollHeight, 120)}px`
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  void sendMessage()
                }
              }}
              className={styles.inputField}
              placeholder={
                matchPool === 'A' && matchStatus === 'closed'
                  ? 'This Constellation chat is closed'
                  : signalType === 'doubt'
                    ? 'pin a doubt...'
                    : signalType === 'resource'
                      ? 'share a link resource...'
                      : visualPool === 'corridor'
                    ? peerPresence === 'focusing'
                      ? 'Partner is focusing. Send only if needed…'
                      : 'say something…'
                    : 'transmit…'
              }
              rows={1}
              disabled={matchPool === 'A' && matchStatus === 'closed'}
            />

            <button
              type="submit"
              disabled={!input.trim() || sending || (matchPool === 'A' && matchStatus === 'closed')}
              className={styles.sendBtn}
            >
              {sending ? '…' : '→'}
            </button>
          </div>
        </form>
      </div>

      {reactionTarget && (
        <div
          className={styles.reactionOverlay}
          onClick={() => setReactionTarget(null)}
          onContextMenu={(event) => {
            event.preventDefault()
            setReactionTarget(null)
          }}
        >
          <div
            className={styles.reactionPicker}
            style={{ left: reactionTarget.x, top: reactionTarget.y - 52 }}
            onClick={(event) => event.stopPropagation()}
          >
            {NOVA_GLYPHS.map((glyph) => (
              <button
                key={glyph}
                type="button"
                className={styles.reactionSelect}
                onClick={() => {
                  void reactToMessage(reactionTarget.messageId, glyph)
                }}
              >
                {glyph}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
