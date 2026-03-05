export type MatchPool = 'A' | 'B'
export type MatchStatus = 'active' | 'closed'
export type VisualPool = 'corridor' | 'constellation'
export type ChatSignalType = 'message' | 'doubt' | 'resource' | 'session_log' | 'system' | 'voice'

export const NOVA_GLYPHS = ['✦', '◎', '∿', '❋', '⟐', '☽'] as const
export type NovaGlyph = (typeof NOVA_GLYPHS)[number]

export const MOOD_ORBS = ['warm', 'curious', 'calm', 'tender', 'grounded'] as const
export type MoodOrb = (typeof MOOD_ORBS)[number]

export type MessageReaction = {
  id: number
  message_id: number
  user_id: string
  glyph: NovaGlyph
  created_at: string
}

export type ChatMessageV2 = {
  id: number
  match_id: string
  sender_id: string
  content: string
  signal_type: ChatSignalType
  signal_meta: Record<string, unknown>
  created_at: string
  mood: MoodOrb | null
  is_whisper: boolean
  whisper_expires_at: string | null
  seen_at: string | null
  reply_to_message_id?: number | null
  reactions: MessageReaction[]
  anchor_state?: {
    isAnchored: boolean
    anchorId: number | null
  }
}

export type VoiceSignalMeta = {
  storage_path: string
  duration_ms: number
  waveform: number[]
  mime_type: 'audio/webm' | 'audio/ogg'
  bytes?: number
}

export type ReplyPreview = {
  id: number
  senderName: string
  label: string
}

export type AnchorSummary = {
  anchorId: number
  messageId: number
  preview: string
  createdAt: string
}

export type EntropyState = {
  isQuiet: boolean
  quietSinceHours: number
  starterCandidates: string[]
}

export type LightSignalState = {
  outboundLightId: number | null
  inboundLightId: number | null
  outboundActive: boolean
  inboundActive: boolean
}

export type ChatPresenceState = {
  peerActive: boolean
  activePeerCount: number
  myLastSeenAt: string | null
  peerLastSeenAt: string | null
}

export type ChatParticipantProfile = {
  id: string
  name: string | null
  photos: string[] | null
  department: string | null
  year: string | null
  hostel: string | null
  interests: string[] | null
}

export function visualPoolForMatchPool(pool: MatchPool | null | undefined): VisualPool {
  return pool === 'A' ? 'constellation' : 'corridor'
}

export function chatPoolName(pool: MatchPool | null | undefined): string {
  return pool === 'A' ? 'Constellation' : 'Corridor'
}

export function chatPoolSubtitle(pool: MatchPool | null | undefined): string {
  return pool === 'A' ? 'Dating/Friendship' : 'Study'
}

export function compatLabelForPool(visualPool: VisualPool): string {
  return visualPool === 'corridor' ? 'Resonance' : 'Orbital Match'
}

export function defaultMoodForPool(visualPool: VisualPool): MoodOrb {
  return visualPool === 'corridor' ? 'warm' : 'curious'
}

export function moodColor(mood: MoodOrb | null): string {
  if (mood === 'warm') return '#e8c96a'
  if (mood === 'curious') return '#a89fd4'
  if (mood === 'calm') return '#7ab8c8'
  if (mood === 'tender') return '#c87878'
  if (mood === 'grounded') return '#8ab87a'
  return 'rgba(255,255,255,0.18)'
}

export function formatLocalTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function isVoiceMessage(message: Pick<ChatMessageV2, 'signal_type'>): boolean {
  return message.signal_type === 'voice'
}

export function asVoiceSignalMeta(input: Record<string, unknown> | null | undefined): VoiceSignalMeta | null {
  if (!input) return null
  const storagePath = typeof input.storage_path === 'string' ? input.storage_path : null
  const durationMs = Number(input.duration_ms)
  const waveform = Array.isArray(input.waveform) ? input.waveform.map((value) => Number(value)) : null
  const mimeType = input.mime_type === 'audio/webm' || input.mime_type === 'audio/ogg' ? input.mime_type : null
  const bytes = input.bytes == null ? undefined : Number(input.bytes)

  if (!storagePath || !Number.isFinite(durationMs) || !waveform || !mimeType) return null
  if (waveform.some((value) => !Number.isFinite(value))) return null

  return {
    storage_path: storagePath,
    duration_ms: durationMs,
    waveform,
    mime_type: mimeType,
    ...(Number.isFinite(bytes) ? { bytes } : {}),
  }
}

export function voiceDurationLabel(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.round(durationMs / 1000))
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}
