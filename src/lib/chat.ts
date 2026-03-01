export type MatchPool = 'A' | 'B'
export type MatchStatus = 'active' | 'closed'
export type VisualPool = 'corridor' | 'constellation'
export type ChatSignalType = 'message' | 'doubt' | 'resource' | 'session_log' | 'system'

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
  reactions: MessageReaction[]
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
