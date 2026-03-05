'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type PointerEvent as ReactPointerEvent, type SetStateAction, type UIEvent } from 'react'
import clsx from 'clsx'
import { createClient } from '@/lib/supabase/client'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { MotionPage } from '@/components/animation/MotionPage'
import { BackIcon, AvatarOrbIcon, OrbitAttachIcon, SendSignalIcon, VoicePulseIcon } from '@/components/icons'
import styles from './chat-detail.module.css'
import { useSFX } from '@/lib/sfx/useSFX'
import {
  NOVA_GLYPHS,
  asVoiceSignalMeta,
  type AnchorSummary,
  type ChatPresenceState,
  type ChatSignalType,
  chatPoolName,
  chatPoolSubtitle,
  compatLabelForPool,
  defaultMoodForPool,
  formatLocalTime,
  isVoiceMessage,
  moodColor,
  visualPoolForMatchPool,
  voiceDurationLabel,
  type ChatMessageV2,
  type ChatParticipantProfile,
  type LightSignalState,
  type MatchPool,
  type MatchStatus,
  type MoodOrb,
  type NovaGlyph,
  type ReplyPreview,
  type VisualPool,
} from '@/lib/chat'
import { computeCompatibility } from '@/lib/chat/compat'
import { buildEntropyState } from '@/lib/chat/entropy'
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
  reply_to_message_id: number | null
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

type MessageAnchorRow = {
  id: number
  message_id: number
  created_at: string
}

type ChatPresenceRow = {
  match_id: string
  user_id: string
  last_seen_at: string
  entered_at: string
}

type LightSignalRow = {
  id: number
  from_user_id: string
  to_user_id: string
  dismissed_at: string | null
  expires_at: string
}

type StudyBundle = {
  session: StudySession | null
  checkpoints: StudyCheckpoint[]
  presence: StudyPresence[]
  error?: string
}

const CLOSE_REASONS = [
  'Not compatible',
  'Different expectations',
  'Personal reasons',
  'Safety concern',
  'Other',
] as const

const PRESENCE_STATES: StudyPresenceState[] = ['focusing', 'break', 'available']
const CHECKPOINT_STATES: StudyCheckpointState[] = ['on_track', 'stuck', 'break']
const CHAT_DETAIL_LOADING_COPY = 'Opening the channel…'
const CHAT_VOICE_BUCKET = 'chat-voice-notes'

type VoiceComposerState = {
  status: 'idle' | 'recording' | 'preview' | 'uploading' | 'failed'
  blob: Blob | null
  mimeType: 'audio/webm' | 'audio/ogg' | null
  durationMs: number
  waveform: number[]
  storagePath?: string | null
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
    reply_to_message_id: row.reply_to_message_id,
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
    if (msg.reply_to_message_id !== local.reply_to_message_id) return false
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

function anchorPreviewForMessage(message: ChatMessageV2) {
  if (isVoiceMessage(message)) {
    const meta = asVoiceSignalMeta(message.signal_meta)
    return `Voice note${meta ? ` · ${voiceDurationLabel(meta.duration_ms)}` : ''}`
  }
  return message.content.trim().slice(0, 120)
}

function quotedMessageLabel(message: ChatMessageV2, senderName: string) {
  if (isVoiceMessage(message)) {
    const meta = asVoiceSignalMeta(message.signal_meta)
    return `${senderName} · Voice note${meta ? ` ${voiceDurationLabel(meta.duration_ms)}` : ''}`
  }
  return `${senderName} · ${message.content.trim().slice(0, 84)}`
}

function whisperDecayStyle(expiresAt: string | null, tick: number) {
  void tick
  if (!expiresAt) return { opacity: 1, blurPx: 0, scale: 1, fading: false }
  const msLeft = new Date(expiresAt).getTime() - Date.now()
  if (msLeft <= 0) return { opacity: 0, blurPx: 4, scale: 0.92, fading: true }
  const hoursLeft = msLeft / (60 * 60 * 1000)
  if (hoursLeft > 18) return { opacity: 1, blurPx: 0, scale: 1, fading: false }
  if (hoursLeft > 6) {
    const progress = (18 - hoursLeft) / 12
    return { opacity: 0.85 + (1 - progress) * 0.15, blurPx: 0, scale: 1, fading: false }
  }
  if (hoursLeft > 1) {
    const progress = (6 - hoursLeft) / 5
    return { opacity: 0.55 + (1 - progress) * 0.3, blurPx: 0, scale: 1, fading: true }
  }
  const ratio = Math.max(0, msLeft / (60 * 60 * 1000))
  return {
    opacity: Math.max(0.2, 0.2 + ratio * 0.35),
    blurPx: 4 - Math.min(4, ratio * 4),
    scale: 0.95 + Math.min(0.05, ratio * 0.05),
    fading: true,
  }
}

function normalizeWaveform(samples: number[], size = 48) {
  if (samples.length === size) return samples.map((sample) => Math.max(0, Math.min(1, sample)))
  const output: number[] = []
  for (let i = 0; i < size; i += 1) {
    const start = Math.floor((i / size) * samples.length)
    const end = Math.max(start + 1, Math.floor(((i + 1) / size) * samples.length))
    const slice = samples.slice(start, end)
    const avg = slice.reduce((sum, value) => sum + Math.abs(value), 0) / slice.length
    output.push(Math.max(0.04, Math.min(1, avg)))
  }
  return output
}

async function extractWaveform(blob: Blob) {
  const audioCtx = new AudioContext()
  try {
    const arrayBuffer = await blob.arrayBuffer()
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0))
    const channel = audioBuffer.getChannelData(0)
    return normalizeWaveform(Array.from(channel.slice(0, Math.min(channel.length, 4800))))
  } finally {
    await audioCtx.close()
  }
}

async function uploadVoiceBlob(params: {
  supabase: ReturnType<typeof createClient>
  matchId: string
  blob: Blob
  mimeType: 'audio/webm' | 'audio/ogg'
  durationMs: number
  waveform: number[]
}) {
  const res = await fetch('/api/chat/voice/upload-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      matchId: params.matchId,
      mimeType: params.mimeType,
      durationMs: params.durationMs,
      bytes: params.blob.size,
      waveform: params.waveform,
    }),
  })

  const data = await res.json() as { storagePath?: string; uploadToken?: string; error?: string }
  if (!res.ok || !data.storagePath || !data.uploadToken) {
    throw new Error(data.error || 'Could not create upload URL')
  }

  const result = await params.supabase.storage
    .from(CHAT_VOICE_BUCKET)
    .uploadToSignedUrl(data.storagePath, data.uploadToken, params.blob)

  if (result.error) throw new Error(result.error.message)
  return data.storagePath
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
  const searchParams = useSearchParams()
  const supabase = createClient()
  const sfx = useSFX()

  const bottomRef = useRef<HTMLDivElement | null>(null)
  const feedRef = useRef<HTMLDivElement | null>(null)
  const composerInputRef = useRef<HTMLTextAreaElement | null>(null)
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
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const recordingChunksRef = useRef<Blob[]>([])
  const recordingStartedAtRef = useRef<number>(0)
  const voicePlaybackUrlsRef = useRef<Map<number, string>>(new Map())
  const voicePlaybackExpiryRef = useRef<Map<number, number>>(new Map())
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null)
  const knownServerMessageIdsRef = useRef<Set<number>>(new Set())
  const transientTimerRef = useRef<Map<string, number>>(new Map())
  const initialConversationCountRef = useRef<number | null>(null)
  const firstThreadSignalPlayedRef = useRef(false)
  // Anti-spam: track last send timestamp (min 500ms between sends)
  const lastSentRef = useRef<number>(0)
  // Idempotency: keyed per optimistic message so retries reuse the same key
  const idempotencyKeysRef = useRef<Map<number, string>>(new Map())
  // Debounce: realtime fetchMessages coalesces rapid-fire events
  const fetchDebounceRef = useRef<number | null>(null)

  const [messages, setMessages] = useState<LocalMessage[]>([])
  const [anchors, setAnchors] = useState<MessageAnchorRow[]>([])
  const [input, setInput] = useState('')
  const [currentUser, setCurrentUser] = useState('')
  const [otherProfile, setOtherProfile] = useState<ChatParticipantProfile | null>(null)
  const [myProfile, setMyProfile] = useState<ChatParticipantProfile | null>(null)
  const [matchPool, setMatchPool] = useState<MatchPool>('B')
  const [matchStatus, setMatchStatus] = useState<MatchStatus>('active')
  const [closedReason, setClosedReason] = useState('')
  const [selectedCloseReason, setSelectedCloseReason] = useState<(typeof CLOSE_REASONS)[number]>(CLOSE_REASONS[0])
  const [customCloseReason, setCustomCloseReason] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [whisperEnabled, setWhisperEnabled] = useState(false)
  const [selectedMood, setSelectedMood] = useState<MoodOrb>('warm')
  const [remoteTypingUntil, setRemoteTypingUntil] = useState(0)
  const [clockTick, setClockTick] = useState(0)
  const [orbitalActive, setOrbitalActive] = useState(false)
  const [ribbonCollapsed, setRibbonCollapsed] = useState(false)
  const [ignitedIds, setIgnitedIds] = useState<number[]>([])
  const [incomingSignalIds, setIncomingSignalIds] = useState<number[]>([])
  const [sentSignalIds, setSentSignalIds] = useState<number[]>([])
  const [reactionTarget, setReactionTarget] = useState<{ messageId: number; x: number; y: number } | null>(null)
  const [replyTargetMessageId, setReplyTargetMessageId] = useState<number | null>(null)
  const [dragState, setDragState] = useState<{ messageId: number | null; dx: number }>({ messageId: null, dx: 0 })
  const [replyFocusId, setReplyFocusId] = useState<number | null>(null)
  const [activeMessageMetaId, setActiveMessageMetaId] = useState<number | null>(null)
  const [overflowMenuOpen, setOverflowMenuOpen] = useState(false)
  const [closeSheetOpen, setCloseSheetOpen] = useState(false)
  const [presenceState, setPresenceState] = useState<ChatPresenceState>({
    peerActive: false,
    activePeerCount: 0,
    myLastSeenAt: null,
    peerLastSeenAt: null,
  })
  const [lightState, setLightState] = useState<LightSignalState>({
    outboundLightId: null,
    inboundLightId: null,
    outboundActive: false,
    inboundActive: false,
  })
  const [voiceComposer, setVoiceComposer] = useState<VoiceComposerState>({
    status: 'idle',
    blob: null,
    mimeType: null,
    durationMs: 0,
    waveform: [],
    storagePath: null,
  })
  const [playingVoiceId, setPlayingVoiceId] = useState<number | null>(null)
  const [voiceRate, setVoiceRate] = useState<Record<number, number>>({})

  const [studySession, setStudySession] = useState<StudySession | null>(null)
  const [studyCheckpoints, setStudyCheckpoints] = useState<StudyCheckpoint[]>([])
  const [studyPresence, setStudyPresence] = useState<StudyPresence[]>([])
  const [studyTopic, setStudyTopic] = useState('')
  const [studyMinutes, setStudyMinutes] = useState(50)
  const [studyBusy, setStudyBusy] = useState(false)
  const [studyStartError, setStudyStartError] = useState('')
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
  const arrivedFromInbox = searchParams.get('from') === 'inbox'
  const arrivedFromDiscoverMatch = searchParams.get('from') === 'discover-match'

  const resetComposerHeight = useCallback(() => {
    if (!composerInputRef.current) return
    composerInputRef.current.style.height = '32px'
  }, [])

  const flashMessageIds = useCallback((
    key: string,
    ids: number[],
    setter: Dispatch<SetStateAction<number[]>>,
    duration = 880,
  ) => {
    if (ids.length === 0) return

    setter((prev) => [...new Set([...prev, ...ids])])

    const existing = transientTimerRef.current.get(key)
    if (existing) window.clearTimeout(existing)

    const timeout = window.setTimeout(() => {
      setter((prev) => prev.filter((id) => !ids.includes(id)))
      transientTimerRef.current.delete(key)
    }, duration)

    transientTimerRef.current.set(key, timeout)
  }, [])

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
        setNotice(data.error || 'Could not complete this study orbit action.')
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

  const fetchAnchors = useCallback(async () => {
    const { data } = await supabase
      .from('message_anchors')
      .select('id, message_id, created_at')
      .eq('match_id', matchId)
      .order('created_at', { ascending: false })

    setAnchors(((data || []) as MessageAnchorRow[]))
  }, [matchId, supabase])

  const fetchPresence = useCallback(async () => {
    if (!currentUser) return
    const { data } = await supabase
      .from('chat_live_presence')
      .select('match_id, user_id, last_seen_at, entered_at')
      .eq('match_id', matchId)
      .order('last_seen_at', { ascending: false })

    const rows = (data || []) as ChatPresenceRow[]
    const mine = rows.find((row) => row.user_id === currentUser) || null
    const peer = rows.find((row) => row.user_id !== currentUser) || null
    const peerActive = !!peer && (Date.now() - new Date(peer.last_seen_at).getTime()) <= 35_000

    setPresenceState({
      peerActive,
      activePeerCount: peerActive ? 1 : 0,
      myLastSeenAt: mine?.last_seen_at || null,
      peerLastSeenAt: peer?.last_seen_at || null,
    })
  }, [currentUser, matchId, supabase])

  const fetchLightSignals = useCallback(async (peerId: string, myId: string) => {
    const now = new Date().toISOString()
    const { data } = await supabase
      .from('profile_light_signals')
      .select('id, from_user_id, to_user_id, dismissed_at, expires_at')
      .or(`and(from_user_id.eq.${myId},to_user_id.eq.${peerId}),and(from_user_id.eq.${peerId},to_user_id.eq.${myId})`)
      .is('dismissed_at', null)
      .gt('expires_at', now)
      .order('created_at', { ascending: false })

    const rows = (data || []) as LightSignalRow[]
    const outbound = rows.find((row) => row.from_user_id === myId && row.to_user_id === peerId) || null
    const inbound = rows.find((row) => row.from_user_id === peerId && row.to_user_id === myId) || null
    setLightState({
      outboundLightId: outbound?.id || null,
      inboundLightId: inbound?.id || null,
      outboundActive: Boolean(outbound),
      inboundActive: Boolean(inbound),
    })
  }, [supabase])

  const fetchMessages = useCallback(async () => {
    const { data } = await supabase
      .from('messages')
      .select('id, match_id, sender_id, content, signal_type, signal_meta, created_at, mood, is_whisper, whisper_expires_at, seen_at, reply_to_message_id, message_reactions(id, message_id, user_id, glyph, created_at)')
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
      transientTimerRef.current.forEach((timeout) => window.clearTimeout(timeout))
      transientTimerRef.current.clear()
      if (voiceAudioRef.current) {
        voiceAudioRef.current.pause()
        voiceAudioRef.current = null
      }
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

        const [{ data: profiles }, { data: existingMessages }, { data: existingAnchors }] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, name, photos, department, year, hostel, interests')
          .in('id', [user.id, otherId]),
        supabase
          .from('messages')
          .select('id, match_id, sender_id, content, signal_type, signal_meta, created_at, mood, is_whisper, whisper_expires_at, seen_at, reply_to_message_id, message_reactions(id, message_id, user_id, glyph, created_at)')
          .eq('match_id', matchId)
          .order('created_at', { ascending: true }),
        supabase
          .from('message_anchors')
          .select('id, message_id, created_at')
          .eq('match_id', matchId)
          .order('created_at', { ascending: false }),
      ])

        const profileRows = (profiles || []) as Partial<ChatParticipantProfile>[]
        setMyProfile(normalizeProfile(profileRows.find((row) => row.id === user.id), user.id))
        setOtherProfile(normalizeProfile(profileRows.find((row) => row.id === otherId), otherId))
        const normalizedExisting = ((existingMessages || []) as MessageRow[]).map(normalizeMessage)
        knownServerMessageIdsRef.current = new Set(normalizedExisting.map((message) => message.id))
        setMessages((prev) => mergeServerWithLocal(normalizedExisting, prev))
        setAnchors((existingAnchors || []) as MessageAnchorRow[])
        void fetchLightSignals(otherId, user.id)
        void fetchPresence()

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
        setLoadError(error instanceof Error ? error.message : 'Could not load this transmission right now.')
        setLoading(false)
      }
    }

    void load()
  }, [fetchLightSignals, fetchPresence, matchId, router, supabase])

  useEffect(() => {
    if (!currentUser || !matchId) return

    void fetch('/api/notifications/chat-open', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matchId }),
    }).catch(() => null)
  }, [currentUser, matchId])

  useEffect(() => {
    if (!currentUser || !matchId) return

    let cancelled = false
    async function heartbeat() {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - studyActivityRef.current > 60_000) return
      const res = await fetch('/api/chat/presence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId }),
      }).catch(() => null)
      if (!res || cancelled) return
      const data = await res.json().catch(() => null) as { activePeerCount?: number } | null
      setPresenceState((prev) => ({
        ...prev,
        activePeerCount: data?.activePeerCount || 0,
        peerActive: (data?.activePeerCount || 0) > 0,
        myLastSeenAt: new Date().toISOString(),
      }))
    }

    void heartbeat()
    const interval = window.setInterval(() => {
      void heartbeat()
    }, 15_000)

    return () => {
      cancelled = true
      window.clearInterval(interval)
    }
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
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_anchors', filter: `match_id=eq.${matchId}` }, () => {
        void fetchAnchors()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_live_presence', filter: `match_id=eq.${matchId}` }, () => {
        void fetchPresence()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profile_light_signals' }, () => {
        if (otherProfile?.id && currentUser) void fetchLightSignals(otherProfile.id, currentUser)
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
  }, [currentUser, debouncedFetchMessages, fetchAnchors, fetchLightSignals, fetchPresence, matchId, matchPool, otherProfile?.id, supabase, syncStudySession])

  useEffect(() => {
    if (matchPool !== 'B') return
    void syncStudySession()

    const interval = window.setInterval(() => {
      void syncStudySession()
    }, 20000)

    return () => window.clearInterval(interval)
  }, [matchPool, syncStudySession])

  useEffect(() => {
    const timer = window.setInterval(() => setClockTick((tick) => tick + 1), 30_000)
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
    sfx.chatThreadOpen()
  }, [sfx])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3000)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (!currentUser || loading || messages.length === 0) return

    const previous = knownServerMessageIdsRef.current
    const next = new Set(previous)
    const incoming: number[] = []
    const sent: number[] = []

    for (const message of messages) {
      if (message.id <= 0 || previous.has(message.id)) continue
      next.add(message.id)
      if (message.sender_id === currentUser) sent.push(message.id)
      else incoming.push(message.id)
    }

    knownServerMessageIdsRef.current = next

    if (sent.length > 0) {
      flashMessageIds(`sent:${sent.join(',')}`, sent, setSentSignalIds, 760)
    }

    if (incoming.length > 0) {
      sfx.chatMessageReceived()
      flashMessageIds(`incoming:${incoming.join(',')}`, incoming, setIncomingSignalIds, 1180)
    }
  }, [currentUser, flashMessageIds, loading, messages, sfx])

  useEffect(() => {
    if (loading) return
    const conversationalCount = messages.filter((message) => message.signal_type !== 'system' && message.signal_type !== 'session_log').length
    if (initialConversationCountRef.current == null) {
      initialConversationCountRef.current = conversationalCount
      return
    }
    if (initialConversationCountRef.current === 0 && conversationalCount > 0 && !firstThreadSignalPlayedRef.current) {
      firstThreadSignalPlayedRef.current = true
      sfx.chatFirstThreadSignal()
    }
  }, [loading, messages, sfx])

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
    if (!replyTargetMessageId) {
      setReplyFocusId(null)
      return
    }

    setReplyFocusId(replyTargetMessageId)
    const timeout = window.setTimeout(() => setReplyFocusId((current) => current === replyTargetMessageId ? null : current), 1400)
    return () => window.clearTimeout(timeout)
  }, [replyTargetMessageId])

  useEffect(() => {
    if (!studySession) {
      setScratchpadDraft('')
      return
    }
    setScratchpadDraft(studySession.scratchpad || '')
  }, [studySession])

  useEffect(() => {
    if (studySession?.status) setStudyStartError('')
  }, [studySession?.status])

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

  const typingBars = useMemo(() => {
    const seedKey = `${matchId}:${otherProfile?.id || 'peer'}`
    const base = buildConstellationStars(seedKey, 5)
    return base.map((star, index) => ({
      height: 6 + Math.round(star.baseOpacity * 20) + index,
      delay: `${(index * 0.13).toFixed(2)}s`,
      duration: `${(1.05 + star.twinkleSec / 6).toFixed(2)}s`,
    }))
  }, [matchId, otherProfile?.id])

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

  const pinnedRibbon = Boolean(notice)

  const anchorsSummary = useMemo<AnchorSummary[]>(() => {
    return anchors
      .map((anchor) => {
        const message = messages.find((item) => item.id === anchor.message_id)
        if (!message) return null
        return {
          anchorId: anchor.id,
          messageId: anchor.message_id,
          preview: anchorPreviewForMessage(message),
          createdAt: anchor.created_at,
        }
      })
      .filter((item): item is AnchorSummary => Boolean(item))
  }, [anchors, messages])

  const replyPreview = useMemo<ReplyPreview | null>(() => {
    if (!replyTargetMessageId) return null
    const message = messages.find((item) => item.id === replyTargetMessageId)
    if (!message) return null
    const senderName = message.sender_id === currentUser ? 'You' : (otherProfile?.name || 'Them')
    return {
      id: message.id,
      senderName,
      label: quotedMessageLabel(message, senderName),
    }
  }, [currentUser, messages, otherProfile?.name, replyTargetMessageId])

  const entropyState = useMemo(() => buildEntropyState({
    messages,
    anchors: anchorsSummary,
    currentUserId: currentUser,
    sharedInterests,
    studyTopic: studySession?.topic || null,
    matchStatus,
  }), [anchorsSummary, currentUser, matchStatus, messages, sharedInterests, studySession?.topic])

  const hasUserMessages = useMemo(
    () => messages.some((message) => message.signal_type !== 'system' && message.signal_type !== 'session_log'),
    [messages],
  )

  const constellationPresenceStars = useMemo(() => {
    if (!presenceState.peerActive || visualPool !== 'constellation') return []
    return [
      { left: '18%', top: '16%', size: 6, delay: '0s' },
      { left: '24%', top: '18%', size: 4, delay: '0.3s' },
    ]
  }, [presenceState.peerActive, visualPool])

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

  function triggerConversationQualityEvaluation(targetMatchId: string) {
    void fetch('/api/matches/quality', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matchId: targetMatchId }),
    })
  }

  async function sendMessage() {
    const content = input.trim()
    if (!content || !currentUser || sending) return

    // Anti-spam: enforce minimum 500ms between sends
    const now = Date.now()
    if (now - lastSentRef.current < 500) return
    lastSentRef.current = now

    if (matchPool === 'A' && matchStatus === 'closed') {
      sfx.chatWarning()
      setNotice('Constellation thread is closed. Wait for next weekend cycle.')
      return
    }

    if (peerPresence === 'focusing' && matchPool === 'B') {
      setNotice('Partner is in Eclipse Focus. Sending as a quiet signal.')
    }

    if (replyTargetMessageId && !messages.some((msg) => msg.id === replyTargetMessageId && msg.match_id === matchId)) {
      sfx.chatWarning()
      setNotice('Reply target is unavailable.')
      return
    }

    registerActivity()
    sfx.chatMessageSent()
    setSending(true)
    setInput('')
    resetComposerHeight()

    const nextSignalType: ChatSignalType = 'message'
    const signalMeta: Record<string, unknown> = {}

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
      reply_to_message_id: replyTargetMessageId,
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
        reply_to_message_id: replyTargetMessageId,
        idempotency_key: idempotencyKey,
      })
      .select('id, match_id, sender_id, content, signal_type, signal_meta, created_at, mood, is_whisper, whisper_expires_at, seen_at, reply_to_message_id, message_reactions(id, message_id, user_id, glyph, created_at)')
      .single()

    if (error || !inserted) {
      sfx.chatWarning()
      setMessages((prev) => prev.map((msg) => (msg.id === tempId ? { ...msg, localStatus: 'failed' } : msg)))
      setNotice('Transmission failed. Tap retry.')
      setSending(false)
      return
    }

    idempotencyKeysRef.current.delete(tempId)
    setMessages((prev) => dedupeById(prev.map((msg) => (msg.id === tempId ? normalizeMessage(inserted as MessageRow) : msg))))
    setReplyTargetMessageId(null)
    resetComposerHeight()
    if (lightState.inboundLightId) {
      void supabase.rpc('dismiss_light_signal', { p_light_id: lightState.inboundLightId })
    }
    triggerConversationQualityEvaluation(matchId)
    setSending(false)
  }

  async function retryMessage(tempMessageId: number) {
    const failedMessage = messages.find((msg) => msg.id === tempMessageId && msg.localStatus === 'failed')
    if (!failedMessage) return
    sfx.chatAction()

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
        reply_to_message_id: failedMessage.reply_to_message_id,
        idempotency_key: retryKey,
      })
      .select('id, match_id, sender_id, content, signal_type, signal_meta, created_at, mood, is_whisper, whisper_expires_at, seen_at, reply_to_message_id, message_reactions(id, message_id, user_id, glyph, created_at)')
      .single()

    if (error || !inserted) {
      // 23505 = unique_violation: original insert already landed, fetch it
      if ((error as { code?: string })?.code === '23505') {
        void fetchMessages()
        idempotencyKeysRef.current.delete(tempMessageId)
        setMessages((prev) => prev.filter((msg) => msg.id !== tempMessageId))
        return
      }
      sfx.chatWarning()
      setMessages((prev) => prev.map((msg) => (msg.id === tempMessageId ? { ...msg, localStatus: 'failed' } : msg)))
      setNotice('Retry failed. Check network and send again.')
      return
    }

    idempotencyKeysRef.current.delete(tempMessageId)
    setMessages((prev) => dedupeById(prev.map((msg) => (msg.id === tempMessageId ? normalizeMessage(inserted as MessageRow) : msg))))
    triggerConversationQualityEvaluation(matchId)
  }

  async function closePoolAConversation() {
    if (matchPool !== 'A' || matchStatus === 'closed') return
    const reason = selectedCloseReason === 'Other' ? customCloseReason.trim() : selectedCloseReason
    if (!reason) {
      sfx.chatWarning()
      setNotice('Add a reason before closing this orbit.')
      return
    }

    const { data, error } = await supabase.rpc('close_pool_a_match', {
      p_match_id: matchId,
      p_reason: reason,
    })

    if (error || !data) {
      sfx.chatWarning()
      setNotice('Could not close this orbit. Please try again.')
      return
    }

    sfx.chatAction()
    setMatchStatus('closed')
    setClosedReason(reason)
    setOverflowMenuOpen(false)
    setCloseSheetOpen(false)
    setCustomCloseReason('')
    setNotice('Orbit closed with reason. No-ghosting policy respected.')
  }

  async function reactToMessage(messageId: number, glyph: NovaGlyph) {
    if (!currentUser) return
    sfx.chatAction()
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
      sfx.chatWarning()
      setNotice('Could not add reaction.')
      return
    }

    await fetchMessages()
  }

  async function toggleAnchor(messageId: number, shouldAnchor: boolean) {
    sfx.chatAction()
    const { data, error } = await supabase.rpc('toggle_message_anchor', {
      p_message_id: messageId,
      p_should_anchor: shouldAnchor,
    })

    if (error) {
      sfx.chatWarning()
      setNotice(error.message.includes('Anchor limit') ? 'Anchor limit reached for this orbit thread.' : 'Could not update anchor.')
      return
    }

    setReactionTarget(null)
    await fetchAnchors()
    const rows = Array.isArray(data) ? data : []
    const anchored = Boolean(rows[0]?.is_anchored)
    setNotice(anchored ? 'Signal anchored.' : 'Signal unanchored.')
  }

  async function startVoiceRecording() {
    if (voiceComposer.status === 'recording') return
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg'
      const recorder = new MediaRecorder(stream, { mimeType })
      recordingChunksRef.current = []
      recordingStartedAtRef.current = Date.now()
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) recordingChunksRef.current.push(event.data)
      }
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop())
        const blob = new Blob(recordingChunksRef.current, { type: mimeType })
        const waveform = await extractWaveform(blob).catch(() => Array.from({ length: 48 }, () => 0.35))
        setVoiceComposer({
          status: 'preview',
          blob,
          mimeType,
          durationMs: Date.now() - recordingStartedAtRef.current,
          waveform,
          storagePath: null,
        })
      }
      recorder.start()
      mediaRecorderRef.current = recorder
      setVoiceComposer({
        status: 'recording',
        blob: null,
        mimeType,
        durationMs: 0,
        waveform: [],
        storagePath: null,
      })
    } catch {
      setNotice('Microphone access is unavailable. Text signals still work.')
    }
  }

  function stopVoiceRecording() {
    const recorder = mediaRecorderRef.current
    if (!recorder || recorder.state === 'inactive') return
    recorder.stop()
  }

  function discardVoiceRecording() {
    setVoiceComposer({
      status: 'idle',
      blob: null,
      mimeType: null,
      durationMs: 0,
      waveform: [],
      storagePath: null,
    })
  }

  async function sendVoiceNote() {
    if (!currentUser || !voiceComposer.blob || !voiceComposer.mimeType) return
    if (matchPool === 'A' && matchStatus === 'closed') {
      setNotice('This Constellation thread is closed.')
      return
    }
    if (replyTargetMessageId && !messages.some((msg) => msg.id === replyTargetMessageId && msg.match_id === matchId)) {
      setNotice('Reply target is unavailable.')
      return
    }
    setVoiceComposer((prev) => ({ ...prev, status: 'uploading' }))

    try {
      const storagePath = await uploadVoiceBlob({
        supabase,
        matchId,
        blob: voiceComposer.blob,
        mimeType: voiceComposer.mimeType,
        durationMs: voiceComposer.durationMs,
        waveform: voiceComposer.waveform,
      })

      const tempId = -Date.now()
      const idempotencyKey = crypto.randomUUID()
      idempotencyKeysRef.current.set(tempId, idempotencyKey)
      const optimistic: LocalMessage = {
        id: tempId,
        match_id: matchId,
        sender_id: currentUser,
        content: '',
        signal_type: 'voice',
        signal_meta: {
          storage_path: storagePath,
          duration_ms: voiceComposer.durationMs,
          waveform: voiceComposer.waveform,
          mime_type: voiceComposer.mimeType,
          bytes: voiceComposer.blob.size,
        },
        created_at: new Date().toISOString(),
        mood: selectedMood,
        is_whisper: false,
        whisper_expires_at: null,
        seen_at: null,
        reply_to_message_id: replyTargetMessageId,
        reactions: [],
        localStatus: 'pending',
      }

      setMessages((prev) => [...prev, optimistic])

      const { data: inserted, error } = await supabase
        .from('messages')
        .insert({
          match_id: matchId,
          sender_id: currentUser,
          content: '',
          signal_type: 'voice',
          signal_meta: {
            storage_path: storagePath,
            duration_ms: voiceComposer.durationMs,
            waveform: voiceComposer.waveform,
            mime_type: voiceComposer.mimeType,
            bytes: voiceComposer.blob.size,
          },
          mood: selectedMood,
          is_whisper: false,
          whisper_expires_at: null,
          reply_to_message_id: replyTargetMessageId,
          idempotency_key: idempotencyKey,
        })
        .select('id, match_id, sender_id, content, signal_type, signal_meta, created_at, mood, is_whisper, whisper_expires_at, seen_at, reply_to_message_id, message_reactions(id, message_id, user_id, glyph, created_at)')
        .single()

      if (error || !inserted) throw new Error(error?.message || 'Voice insert failed')

      idempotencyKeysRef.current.delete(tempId)
      setMessages((prev) => dedupeById(prev.map((msg) => (msg.id === tempId ? normalizeMessage(inserted as MessageRow) : msg))))
      discardVoiceRecording()
      setReplyTargetMessageId(null)
    } catch (error) {
      setVoiceComposer((prev) => ({ ...prev, status: 'failed' }))
      setNotice(error instanceof Error ? error.message : 'Voice transmission failed.')
    }
  }

  async function playVoiceMessage(message: LocalMessage) {
    const voiceMeta = asVoiceSignalMeta(message.signal_meta)
    if (!voiceMeta) return

    if (voiceAudioRef.current && playingVoiceId === message.id) {
      voiceAudioRef.current.pause()
      voiceAudioRef.current.currentTime = 0
      voiceAudioRef.current = null
      setPlayingVoiceId(null)
      return
    }

    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause()
      voiceAudioRef.current.currentTime = 0
      voiceAudioRef.current = null
    }

    const now = Date.now()
    let url = voicePlaybackUrlsRef.current.get(message.id) || ''
    const expiry = voicePlaybackExpiryRef.current.get(message.id) || 0

    if (!url || expiry <= now) {
      const res = await fetch('/api/chat/voice/playback-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId, storagePath: voiceMeta.storage_path }),
      })
      const data = await res.json() as { playbackUrl?: string; expiresIn?: number; error?: string }
      if (!res.ok || !data.playbackUrl) {
        setNotice(data.error || 'Could not load voice note.')
        return
      }
      url = data.playbackUrl
      voicePlaybackUrlsRef.current.set(message.id, url)
      voicePlaybackExpiryRef.current.set(message.id, now + ((data.expiresIn || 60) * 1000))
    }

    const audio = new Audio(url)
    voiceAudioRef.current = audio
    audio.playbackRate = voiceRate[message.id] || 1
    setPlayingVoiceId(message.id)
    audio.onended = () => {
      if (voiceAudioRef.current === audio) voiceAudioRef.current = null
      setPlayingVoiceId((current) => current === message.id ? null : current)
    }
    audio.onerror = () => {
      if (voiceAudioRef.current === audio) voiceAudioRef.current = null
      setPlayingVoiceId(null)
      setNotice('Playback failed.')
    }
    await audio.play().catch(() => {
      if (voiceAudioRef.current === audio) voiceAudioRef.current = null
      setPlayingVoiceId(null)
      setNotice('Playback failed.')
    })
  }

  async function leaveLight() {
    if (!otherProfile?.id) return
    const { data, error } = await supabase.rpc('leave_light_signal', {
      p_to_user_id: otherProfile.id,
      p_source_match_id: matchId,
    })
    if (error) {
      setNotice('Could not leave a light.')
      return
    }
    const row = Array.isArray(data) ? data[0] : data
    setLightState((prev) => ({
      ...prev,
      outboundActive: true,
      outboundLightId: Number(row?.id || prev.outboundLightId || 0) || prev.outboundLightId,
    }))
    setNotice('Light left.')
  }

  async function dismissInboundLight() {
    if (!lightState.inboundLightId) return
    const { error } = await supabase.rpc('dismiss_light_signal', {
      p_light_id: lightState.inboundLightId,
    })
    if (!error) {
      setLightState((prev) => ({
        ...prev,
        inboundActive: false,
        inboundLightId: null,
      }))
    }
  }

  async function startStudySession() {
    const topic = studyTopic.trim()
    if (topic.length < 3) {
      setStudyStartError('Add a study topic first.')
      return
    }

    setStudyStartError('')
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
      setNotice(data.error || 'Could not log checkpoint.')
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
      setNotice(data.error || 'Could not update focus signal.')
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
      setNotice(data.error || 'Could not schedule next orbit.')
      setRematchLoading(false)
      return
    }

    const scheduled = data.rematch?.scheduled_for ? new Date(data.rematch.scheduled_for) : null
    setNotice(scheduled ? `Next orbit set for ${scheduled.toLocaleString()}` : 'Next orbit scheduled.')
    setRematchLoading(false)
  }

  async function joinLobby() {
    const topic = lobbyTopic.trim() || studySession?.topic || ''
    if (!topic) {
      setNotice('Enter a topic to join the corridor lobby.')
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
      setNotice(data.error || 'Could not join corridor lobby.')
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

  function jumpToMessage(messageId: number) {
    setReplyFocusId(messageId)
    setActiveMessageMetaId(messageId)
    const node = document.querySelector(`[data-message-id="${messageId}"]`)
    if (!node) return
    node.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const timeout = window.setTimeout(() => {
      setReplyFocusId((current) => current === messageId ? null : current)
    }, 1200)
    transientTimerRef.current.set(`jump:${messageId}`, timeout)
  }

  function beginReplyGesture(messageId: number, event: ReactPointerEvent<HTMLDivElement>) {
    setDragState({ messageId, dx: 0 })
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveReplyGesture(messageId: number, event: ReactPointerEvent<HTMLDivElement>) {
    if (dragState.messageId !== messageId) return
    const dx = Math.max(0, event.movementX > 0 ? dragState.dx + event.movementX : dragState.dx + event.movementX)
    setDragState({ messageId, dx: Math.max(0, Math.min(64, dx)) })
  }

  function endReplyGesture(messageId: number) {
    if (dragState.messageId === messageId && dragState.dx >= 48) {
      sfx.chatAction()
      setReplyTargetMessageId(messageId)
      setNotice('Reply link attached.')
    }
    setDragState({ messageId: null, dx: 0 })
  }

  function beginLongPress(messageId: number, x: number, y: number) {
    if (longPressRef.current) window.clearTimeout(longPressRef.current)
    longPressRef.current = window.setTimeout(() => {
      sfx.chatPanelOpen()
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
      <MotionPage className={styles.loaderShell} variant="slide-right">
        <p className={styles.loaderText}>{CHAT_DETAIL_LOADING_COPY}</p>
      </MotionPage>
    )
  }

  if (loadError) {
    return (
      <MotionPage className={styles.shell} variant="slide-right">
        <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 20 }}>
          <div style={{ maxWidth: 420, width: '100%', textAlign: 'center' }}>
            <p style={{ margin: 0, fontWeight: 700 }}>Could not load this transmission thread</p>
            <p style={{ margin: '8px 0 16px', opacity: 0.85, fontSize: 13 }}>{loadError}</p>
            <button onClick={() => { sfx.chatThreadClose(); router.replace('/chat?notice=load-failed') }} className={styles.backBtn}>
              <BackIcon size={14} /> Back to transmissions
            </button>
          </div>
        </div>
      </MotionPage>
    )
  }

  return (
    <MotionPage
      className={clsx(
        styles.shell,
        visualPool === 'corridor' ? styles.corridor : styles.constellation,
        isNight && styles.nightShift,
        arrivedFromInbox && styles.arriveFromInbox,
        arrivedFromDiscoverMatch && styles.arriveFromDiscoverMatch,
      )}
      variant="slide-right"
      data-pool={visualPool}
    >
      <div className={styles.frame}>
        <header className={styles.headerZone}>
          <button onClick={() => { sfx.chatThreadClose(); router.push('/chat') }} className={styles.backBtn}>
            <BackIcon size={12} /> Back
          </button>

          <div className={styles.avatar}>
            {otherProfile?.photos?.[0]
              ? <img src={otherProfile.photos[0]} alt={`${otherProfile?.name || 'Signal'} avatar`} className={styles.avatarImage} />
              : <AvatarOrbIcon size={22} />}
            <span className={styles.statusRing} />
            <span className={styles.moodPulse} style={{ background: moodColor(latestRemoteMood) }} />
          </div>

          <div className={styles.headerCopy}>
            <h1>{otherProfile?.name || 'Transmission'}</h1>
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
            <button
              type="button"
              className={styles.headerActionBtn}
              aria-label="More options"
              onClick={() => {
                overflowMenuOpen ? sfx.chatPanelClose() : sfx.chatPanelOpen()
                setOverflowMenuOpen((open) => !open)
                setCloseSheetOpen(false)
              }}
            >
              ⋯
            </button>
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
          ) : (
            <div className={styles.ribbonContent}>
              <span className={styles.ribbonTag}>{chatPoolName(matchPool)} · {chatPoolSubtitle(matchPool)}</span>
              <p className={styles.ribbonCopy}>
                {matchPool === 'A' && matchStatus === 'closed'
                  ? `This orbit thread is closed${closedReason ? ` · Reason: ${closedReason}` : ''}.`
                  : presenceState.peerActive && visualPool === 'constellation'
                  ? 'You’re both here now.'
                  : lightState.outboundActive && !hasUserMessages
                    ? 'You left a light on for them.'
                    : lightState.inboundActive && !hasUserMessages
                      ? 'They left a light.'
                      : sharedInterests.length > 0
                  ? `Shared signals: ${sharedInterests.join(' · ')}`
                  : 'Keep the rhythm. The strip responds to reciprocity, timing, and mood alignment.'}
              </p>
              {anchorsSummary[0] ? (
                <button type="button" className={styles.ribbonAnchor} onClick={() => jumpToMessage(anchorsSummary[0].messageId)}>
                  Anchor · {anchorsSummary[0].preview}{anchorsSummary.length > 1 ? ` · +${anchorsSummary.length - 1} more` : ''}
                </button>
              ) : null}
              {entropyState.isQuiet && !studySession?.status ? (
                <div className={styles.entropyCard}>
                  <span className={styles.entropyIcon}>☽</span>
                  <div className={styles.entropyCopy}>
                    <strong>This orbit thread has been quiet.</strong>
                    <span>{entropyState.quietSinceHours}h since the last incoming signal.</span>
                  </div>
                  <div className={styles.entropyActions}>
                    {entropyState.starterCandidates.map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        className={styles.entropyBtn}
                        onClick={() => setInput(starter)}
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              {(lightState.inboundActive || lightState.outboundActive) && !hasUserMessages ? (
                <div className={styles.lightSignalRow}>
                  {!lightState.outboundActive ? (
                    <button type="button" className={styles.lightSignalBtn} onClick={() => void leaveLight()}>
                      Leave a light
                    </button>
                  ) : (
                    <span className={styles.lightSignalPill}>Light active</span>
                  )}
                  {lightState.inboundActive ? (
                    <button type="button" className={styles.lightSignalBtn} onClick={() => void dismissInboundLight()}>
                      Dismiss
                    </button>
                  ) : null}
                </div>
              ) : null}

              {matchPool === 'B' ? (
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
                        placeholder="Orbit scratchpad (max 500 chars)"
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
                        placeholder={studySession.topic || 'Corridor lobby topic'}
                      />
                      <button type="button" className={styles.studyActionBtn} onClick={() => void joinLobby()}>
                        Join Corridor Lobby
                      </button>
                      {lobbyState?.state && lobbyState.state !== 'left' && (
                        <button type="button" className={styles.studyActionBtn} onClick={() => void leaveLobby()}>
                          Leave
                        </button>
                      )}
                    </div>
                    {lobbyState && (
                      <p className={styles.studyStats}>Corridor lobby: {lobbyState.state || 'none'} · {lobbyState.active} active · {lobbyState.queued} queued</p>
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
                        onChange={(event) => {
                          setStudyTopic(event.target.value.slice(0, 120))
                          if (studyStartError) setStudyStartError('')
                        }}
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
                    {studyStartError ? <p className={styles.studyInlineError}>{studyStartError}</p> : null}
                  </div>
                )}
              </div>
              ) : null}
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
              {constellationPresenceStars.map((star, index) => (
                <span
                  key={`presence-${index}`}
                  className={clsx(styles.star, styles.presenceStar)}
                  style={{
                    left: star.left,
                    top: star.top,
                    width: `${star.size}px`,
                    height: `${star.size}px`,
                    animationDelay: star.delay,
                  }}
                />
              ))}
            </div>
          )}

          {messages.length === 0 ? (
            <div className={styles.emptyState}>
              <p className={styles.emptyTitle}>Send first transmission</p>
              <p className={styles.emptyCopy}>Open this transmission and keep the signal alive.</p>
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
                  <div
                    key={msg.id}
                    className={clsx(styles.signalRow, isMe ? styles.signalMine : styles.signalThem)}
                    style={{ ['--msg-delay' as string]: `${Math.min(index, 10) * 28}ms` }}
                  >
                    {!isMe && <div className={styles.signalAvatar}>{otherProfile?.name?.slice(0, 1) || '•'}</div>}

                    <div className={styles.signalWrap}>
                      {msg.reply_to_message_id ? (
                        <div className={styles.replyChip}>
                          {(() => {
                            const replyMessage = messages.find((item) => item.id === msg.reply_to_message_id)
                            if (!replyMessage) return 'Replying to an earlier signal'
                            const senderName = replyMessage.sender_id === currentUser ? 'You' : (otherProfile?.name || 'Them')
                            return quotedMessageLabel(replyMessage, senderName)
                          })()}
                        </div>
                      ) : null}
                      <div
                        data-message-id={msg.id}
                        className={clsx(
                          styles.signalCard,
                          msg.signal_type === 'doubt' && styles.signalDoubt,
                          msg.signal_type === 'resource' && styles.signalResource,
                          msg.signal_type === 'voice' && styles.signalVoice,
                          msg.signal_type === 'voice' && playingVoiceId === msg.id && styles.signalVoicePlaying,
                          msg.signal_type === 'message' && isMe && styles.signalMessageMine,
                          msg.signal_type === 'message' && !isMe && styles.signalMessageThem,
                          msg.localStatus === 'pending' && styles.signalPending,
                          msg.localStatus === 'failed' && styles.signalFailed,
                          incomingSignalIds.includes(msg.id) && styles.signalIncomingFresh,
                          sentSignalIds.includes(msg.id) && styles.signalSentFresh,
                          replyFocusId === msg.id && styles.signalReplyTarget,
                          msg.is_whisper && styles.whisper,
                          anchors.some((anchor) => anchor.message_id === msg.id) && styles.anchoredMessage,
                          orbitalActive && styles.orbitalActive,
                        )}
                        style={{
                          ['--phase' as string]: `${index * 0.4}s`,
                          ['--mood-color' as string]: moodColor(msg.mood),
                          ['--reply-shift' as string]: dragState.messageId === msg.id ? `${dragState.dx}px` : '0px',
                          ...(() => {
                            const whisperStyle = msg.is_whisper ? whisperDecayStyle(msg.whisper_expires_at, clockTick) : null
                            return whisperStyle ? {
                              ['--whisper-opacity' as string]: whisperStyle.opacity,
                              ['--whisper-blur' as string]: `${whisperStyle.blurPx}px`,
                              ['--whisper-scale' as string]: `${whisperStyle.scale}`,
                            } : {}
                          })(),
                        }}
                        onContextMenu={(event) => {
                          event.preventDefault()
                          setReactionTarget({ messageId: msg.id, x: event.clientX, y: event.clientY })
                        }}
                        onPointerDown={(event) => {
                          beginReplyGesture(msg.id, event)
                          beginLongPress(msg.id, event.clientX, event.clientY)
                        }}
                        onPointerMove={(event) => moveReplyGesture(msg.id, event)}
                        onPointerUp={() => {
                          clearLongPress()
                          endReplyGesture(msg.id)
                        }}
                        onPointerCancel={() => endReplyGesture(msg.id)}
                        onPointerLeave={clearLongPress}
                        onClick={() => {
                          setActiveMessageMetaId((current) => (current === msg.id ? null : msg.id))
                          registerActivity()
                        }}
                      >
                        <span className={styles.signalShine} />
                        {anchors.some((anchor) => anchor.message_id === msg.id) ? <span className={styles.anchorGlyph}>⟐</span> : null}
                        {msg.signal_type === 'voice' ? (
                          (() => {
                            const voiceMeta = asVoiceSignalMeta(msg.signal_meta)
                            return (
                              <div className={styles.voiceCard}>
                                <button
                                  type="button"
                                  className={clsx(styles.voicePlayBtn, playingVoiceId === msg.id && styles.voicePlayBtnActive)}
                                  onClick={() => void playVoiceMessage(msg)}
                                >
                                  {playingVoiceId === msg.id ? '■' : '▶'}
                                </button>
                                <div className={clsx(styles.voiceWave, playingVoiceId === msg.id && styles.voiceWavePlaying)}>
                                  {(voiceMeta?.waveform || []).map((bucket, bucketIndex) => (
                                    <span
                                      key={`${msg.id}-${bucketIndex}`}
                                      className={clsx(styles.voiceBar, playingVoiceId === msg.id && styles.voiceBarPlaying)}
                                      style={{ height: `${Math.max(18, bucket * 42)}px` }}
                                    />
                                  ))}
                                </div>
                                <button
                                  type="button"
                                  className={styles.voiceRateBtn}
                                  onClick={() => setVoiceRate((prev) => {
                                    const next = prev[msg.id] === 2 ? 1 : prev[msg.id] === 1.5 ? 2 : 1.5
                                    return { ...prev, [msg.id]: next }
                                  })}
                                >
                                  {(voiceRate[msg.id] || 1)}x
                                </button>
                                <span className={styles.voiceDuration}>{voiceMeta ? voiceDurationLabel(voiceMeta.duration_ms) : '0:00'}</span>
                              </div>
                            )
                          })()
                        ) : (
                          <p>{msg.content}</p>
                        )}
                        {msg.localStatus === 'pending' ? <span className={styles.signalPendingTag}>Sending…</span> : null}
                        {msg.is_whisper && <span className={styles.whisperTag}>Disappearing · 24h{whisperDecayStyle(msg.whisper_expires_at, clockTick).fading ? ' · fading' : ''}</span>}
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

                      {activeMessageMetaId === msg.id || msg.localStatus === 'failed' ? (
                        <div className={styles.signalMetaLine}>
                          {activeMessageMetaId === msg.id ? <span>{formatLocalTime(msg.created_at)}</span> : null}
                          {msg.localStatus === 'failed' ? (
                            <button type="button" className={styles.retryBtn} onClick={() => void retryMessage(msg.id)}>
                              Retry
                            </button>
                          ) : null}
                          {activeMessageMetaId === msg.id && isMe && msg.seen_at && (
                            <span className={clsx(styles.readReceipt, ignitedIds.includes(msg.id) && styles.readIgnite)}>
                              {visualPool === 'corridor' ? '✦' : '✦✦'}
                            </span>
                          )}
                        </div>
                      ) : null}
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
                  {typingBars.map((bar, index) => (
                    <span
                      key={`typing-${index}`}
                      className={styles.signalBar}
                      style={{ height: `${bar.height}px`, animationDelay: bar.delay, animationDuration: bar.duration }}
                    />
                  ))}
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
          {replyPreview ? (
            <div className={styles.replyPreview}>
              <button type="button" className={styles.replyPreviewLink} onClick={() => { sfx.chatAction(); jumpToMessage(replyPreview.id) }}>
                {replyPreview.label}
              </button>
              <button type="button" className={styles.replyPreviewClose} onClick={() => { sfx.chatPanelClose(); setReplyTargetMessageId(null) }}>
                ×
              </button>
            </div>
          ) : null}
          {voiceComposer.status !== 'idle' ? (
            <div className={styles.voiceComposer}>
              <div className={styles.voiceWave}>
                {(voiceComposer.waveform.length ? voiceComposer.waveform : Array.from({ length: 24 }, () => 0.4)).map((bucket, index) => (
                  <span
                    key={`composer-${index}`}
                    className={clsx(styles.voiceBar, voiceComposer.status === 'recording' && styles.voiceBarPlaying)}
                    style={{ height: `${Math.max(14, bucket * 36)}px` }}
                  />
                ))}
              </div>
              <span className={styles.voiceDuration}>{voiceDurationLabel(voiceComposer.durationMs)}</span>
              {voiceComposer.status === 'recording' ? (
                <button type="button" className={styles.voiceComposerBtn} onClick={stopVoiceRecording}>Stop</button>
              ) : (
                <>
                  <button type="button" className={styles.voiceComposerBtn} onClick={discardVoiceRecording}>Discard</button>
                  <button type="button" className={styles.voiceComposerBtn} onClick={() => void sendVoiceNote()}>
                    {voiceComposer.status === 'uploading' ? 'Uploading…' : voiceComposer.status === 'failed' ? 'Retry Upload' : 'Send Voice'}
                  </button>
                </>
              )}
            </div>
          ) : null}
          <div className={styles.composerExtras}>
            <button
              type="button"
              className={clsx(styles.whisperToggle, whisperEnabled && styles.whisperActive)}
              onClick={() => {
                sfx.chatAction()
                setWhisperEnabled((enabled) => {
                  const next = !enabled
                  setNotice(`Disappearing transmissions turned ${next ? 'on' : 'off'}`)
                  return next
                })
                registerActivity()
              }}
            >
              Disappearing {whisperEnabled ? 'On' : 'Off'}
            </button>
          </div>

          <div className={styles.composerRow}>
            <div className={styles.actionBtns}>
              <button
                type="button"
                className={clsx(styles.actionBtn, voiceComposer.status === 'recording' && styles.actionBtnRecording)}
                aria-label="Voice note"
                onClick={() => {
                  if (voiceComposer.status === 'recording') {
                    sfx.chatAction()
                    stopVoiceRecording()
                    return
                  }
                  if (voiceComposer.status === 'preview' || voiceComposer.status === 'failed' || voiceComposer.status === 'uploading') return
                  sfx.chatPanelOpen()
                  void startVoiceRecording()
                }}
              >
                {voiceComposer.status === 'recording' ? '■' : <VoicePulseIcon size={17} active />}
              </button>
              <button type="button" className={styles.actionBtn} aria-label="Attach" onClick={() => sfx.chatAction()}>
                <OrbitAttachIcon size={17} active />
              </button>
            </div>

            <textarea
              ref={composerInputRef}
              value={input}
              onChange={(event) => {
                const next = event.target.value
                setInput(next)
                registerActivity()
                if (next.trim()) triggerTypingPing()

                const node = event.target
                node.style.height = '0px'
                node.style.height = `${Math.min(node.scrollHeight, 104)}px`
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
                  ? 'This Constellation thread is closed'
                  : visualPool === 'corridor'
                    ? peerPresence === 'focusing'
                      ? 'Partner is focusing. Send only if needed…'
                      : 'say something…'
                    : 'TRANSMIT...'
              }
              rows={1}
              disabled={matchPool === 'A' && matchStatus === 'closed'}
            />

            <button
              type="submit"
              disabled={!input.trim() || sending || (matchPool === 'A' && matchStatus === 'closed')}
              className={clsx(
                styles.sendBtn,
                input.trim() && styles.sendBtnReady,
                sending && styles.sendBtnSending,
              )}
            >
              {sending ? '…' : isNight ? '☽' : <SendSignalIcon size={18} active />}
            </button>
          </div>
        </form>
      </div>

      {overflowMenuOpen ? (
        <div className={styles.menuOverlay} onClick={() => {
          sfx.chatPanelClose()
          setOverflowMenuOpen(false)
          setCloseSheetOpen(false)
        }}>
          <div className={styles.overflowMenu} onClick={(event) => event.stopPropagation()}>
            {matchPool === 'A' ? (
              <button
                type="button"
                className={styles.overflowAction}
                onClick={() => {
                  closeSheetOpen ? sfx.chatPanelClose() : sfx.chatPanelOpen()
                  setCloseSheetOpen((open) => !open)
                }}
              >
                Close orbit
              </button>
            ) : null}
            {closeSheetOpen && matchPool === 'A' ? (
              <div className={styles.closeSheet}>
                <span className={styles.closeSheetTag}>Close orbit</span>
                <p className={styles.closeSheetCopy}>Close with a reason before opening a new Constellation thread.</p>
                {matchStatus === 'closed' ? (
                  <p className={styles.closeSheetClosed}>Already closed{closedReason ? ` · ${closedReason}` : ''}</p>
                ) : (
                  <>
                    <select
                      value={selectedCloseReason}
                      onChange={(event) => setSelectedCloseReason(event.target.value as (typeof CLOSE_REASONS)[number])}
                      className={styles.policySelect}
                    >
                      {CLOSE_REASONS.map((reason) => (
                        <option key={reason} value={reason}>{reason}</option>
                      ))}
                    </select>
                    {selectedCloseReason === 'Other' ? (
                      <textarea
                        value={customCloseReason}
                        onChange={(event) => setCustomCloseReason(event.target.value)}
                        className={styles.closeReasonInput}
                        rows={2}
                        placeholder="Write your reason"
                      />
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void closePoolAConversation()}
                      className={styles.policyBtn}
                      disabled={selectedCloseReason === 'Other' && !customCloseReason.trim()}
                    >
                      Close
                    </button>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {reactionTarget && (
        <div
          className={styles.reactionOverlay}
          onClick={() => {
            sfx.chatPanelClose()
            setReactionTarget(null)
          }}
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
            <button
              type="button"
              className={styles.anchorSelect}
              onClick={() => {
                const anchored = anchors.some((anchor) => anchor.message_id === reactionTarget.messageId)
                void toggleAnchor(reactionTarget.messageId, !anchored)
              }}
            >
              {anchors.some((anchor) => anchor.message_id === reactionTarget.messageId) ? 'Unanchor' : 'Anchor'}
            </button>
          </div>
        </div>
      )}
    </MotionPage>
  )
}
