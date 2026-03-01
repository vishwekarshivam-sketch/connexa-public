export type CollabMode = 'solo_presence' | 'pair_orbit' | 'group_cluster'
export type StudyPresenceState = 'focusing' | 'break' | 'available'
export type StudySessionStatus = 'proposed' | 'active' | 'closed' | 'declined' | 'expired'
export type StudyCheckpointState = 'on_track' | 'stuck' | 'break'

export type CorridorPrefs = {
  collab_mode?: CollabMode
  study_windows?: string[]
  study_spots?: string[]
  open_to_group?: boolean
  partner_note?: string
  frequency_class?: string
}

export type StudySession = {
  id: string
  match_id: string
  proposed_by: string
  accepted_by: string | null
  topic: string
  planned_minutes: number
  status: StudySessionStatus
  started_at: string | null
  auto_close_at: string | null
  close_summary: Record<string, unknown> | null
  closed_reason: string | null
  extend_requested_by: string | null
  extend_requested_at: string | null
  extend_minutes: number | null
  scratchpad: string
  last_activity_at: string | null
  drift_nudge_at: string | null
  created_at: string
  updated_at: string
}

export type StudyCheckpoint = {
  id: number
  session_id: string
  user_id: string
  checkpoint_at: string
  checkpoint_slot: number
  state: StudyCheckpointState
  note: string | null
}

export type StudyPresence = {
  id: number
  match_id: string
  user_id: string
  presence_state: StudyPresenceState
  updated_at: string
}

export type StudyLobby = {
  id: string
  topic_slug: string
  title: string
  capacity: number
}

export type ReliabilityScore = {
  user_id: string
  started_sessions: number
  completed_sessions: number
  no_show_sessions: number
  score: number
}

const WINDOW_WEIGHT = 8
const SPOT_WEIGHT = 4
const MODE_WEIGHT = 7
const GROUP_WEIGHT = 3
const RELIABILITY_WEIGHT = 0.2

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => (typeof item === 'string' ? item.trim().toLowerCase() : ''))
    .filter(Boolean)
}

export function parseCorridorPrefs(input: unknown): CorridorPrefs {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {}
  const raw = input as Record<string, unknown>
  return {
    collab_mode: parseCollabMode(raw.collab_mode),
    study_windows: normalizeStringArray(raw.study_windows),
    study_spots: normalizeStringArray(raw.study_spots),
    open_to_group: typeof raw.open_to_group === 'boolean' ? raw.open_to_group : undefined,
    partner_note: typeof raw.partner_note === 'string' ? raw.partner_note.slice(0, 100) : undefined,
    frequency_class: typeof raw.frequency_class === 'string' ? raw.frequency_class.slice(0, 48) : undefined,
  }
}

export function parseCollabMode(value: unknown): CollabMode | undefined {
  if (value === 'solo_presence' || value === 'pair_orbit' || value === 'group_cluster') return value
  return undefined
}

function overlapScore(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0
  const setA = new Set(a)
  const shared = b.filter((item) => setA.has(item)).length
  return shared / Math.max(a.length, b.length)
}

export function corridorAlignmentScore(
  mineRaw: unknown,
  otherRaw: unknown,
  reliabilityScore: number | null | undefined = null,
): number {
  const mine = parseCorridorPrefs(mineRaw)
  const other = parseCorridorPrefs(otherRaw)

  let score = 0

  const windowOverlap = overlapScore(mine.study_windows || [], other.study_windows || [])
  score += windowOverlap * WINDOW_WEIGHT

  const spotOverlap = overlapScore(mine.study_spots || [], other.study_spots || [])
  score += spotOverlap * SPOT_WEIGHT

  if (mine.collab_mode && other.collab_mode && mine.collab_mode === other.collab_mode) {
    score += MODE_WEIGHT
  }

  if (mine.open_to_group && other.open_to_group) {
    score += GROUP_WEIGHT
  }

  if (typeof reliabilityScore === 'number') {
    score += Math.max(0, Math.min(100, reliabilityScore)) * RELIABILITY_WEIGHT
  }

  return Number(score.toFixed(3))
}

export function remainingSessionSeconds(autoCloseAt: string | null): number {
  if (!autoCloseAt) return 0
  return Math.max(0, Math.floor((new Date(autoCloseAt).getTime() - Date.now()) / 1000))
}

export function isSessionExpiringSoon(autoCloseAt: string | null, withinMinutes = 5): boolean {
  const remaining = remainingSessionSeconds(autoCloseAt)
  return remaining > 0 && remaining <= withinMinutes * 60
}

export function studyCheckpointSlot(startedAt: string | null, intervalMinutes = 25): number {
  if (!startedAt) return 0
  const deltaMs = Math.max(0, Date.now() - new Date(startedAt).getTime())
  return Math.floor(deltaMs / (intervalMinutes * 60 * 1000))
}

export function slugifyTopic(topic: string): string {
  return topic
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64)
}

export function computeReliabilityScore(started: number, completed: number, noShow: number): number {
  const raw = 70 + started * 1 + completed * 4 - noShow * 8
  return Math.max(0, Math.min(100, Math.round(raw)))
}
