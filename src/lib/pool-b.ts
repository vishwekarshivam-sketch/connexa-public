// Global optimistic state contract — use this for ALL write operations across the app.
// pending = submitted locally, awaiting server confirmation
// confirmed = server acknowledged (safe to treat as real)
// failed = server rejected or network error; show retry affordance
export type OptimisticStatus = 'pending' | 'confirmed' | 'failed'

export type PoolState = 'forming' | 'active' | 'resting' | 'closed'
export type PoolRole = 'anchor' | 'scout' | 'timekeeper' | 'floater'
export type PoolMemberStatus = 'active' | 'left' | 'invited'
export type PoolSessionStatus = 'proposed' | 'active' | 'closed' | 'cancelled' | 'expired'
export type PoolPresenceState = 'focusing' | 'break' | 'available'
export type PoolStreakState = 'dim' | 'warm' | 'bright' | 'blaze' | 'at_risk'

export type StudyPool = {
  id: string
  name: string
  state: PoolState
  max_members: number
  charter_answers: Record<string, string> | null
  charter_completed_at: string | null
  streak_count: number
  streak_state: PoolStreakState
  streak_last_activity_date: string | null
  health_score: number
  created_by: string
  created_at: string
  updated_at: string
}

export type PoolMember = {
  id: number
  pool_id: string
  user_id: string
  role: PoolRole
  status: PoolMemberStatus
  joined_at: string
  left_at: string | null
  sessions_joined: number
  sessions_completed: number
  contribution_points: number
  created_at: string
  updated_at: string
}

export type PoolSession = {
  id: string
  pool_id: string
  started_by: string
  accepted_by: string | null
  topic: string
  planned_minutes: number
  status: PoolSessionStatus
  started_at: string | null
  auto_close_at: string | null
  extend_requested_by: string | null
  extend_requested_at: string | null
  extend_minutes: number | null
  declaration: string | null
  reflection: string | null
  close_reason: string | null
  created_at: string
  updated_at: string
}

export type PoolSessionParticipantState = 'proposed' | 'accepted' | 'declined' | 'left'

export type PoolSessionParticipant = {
  id: number
  session_id: string
  user_id: string
  response_state: PoolSessionParticipantState
  responded_at: string | null
  joined_at: string | null
  left_at: string | null
  created_at: string
  updated_at: string
}

export type PoolSessionPresence = {
  id: number
  pool_session_id: string
  user_id: string
  presence_state: PoolPresenceState
  updated_at: string
}

export type PoolBundle = {
  pool: StudyPool
  members: PoolMember[]
  currentSession: PoolSession | null
  participants: PoolSessionParticipant[]
  presence: PoolSessionPresence[]
  streak: {
    count: number
    state: PoolStreakState
    atRisk: boolean
  }
}

export const POOL_B_ROLES: PoolRole[] = ['anchor', 'scout', 'timekeeper', 'floater']
export const POOL_B_STATES: PoolState[] = ['forming', 'active', 'resting', 'closed']

export function normalizeRole(value: unknown): PoolRole | null {
  if (value === 'anchor' || value === 'scout' || value === 'timekeeper' || value === 'floater') return value
  return null
}

export function normalizePoolState(value: unknown): PoolState | null {
  if (value === 'forming' || value === 'active' || value === 'resting' || value === 'closed') return value
  return null
}

export function normalizePresenceState(value: unknown): PoolPresenceState | null {
  if (value === 'focusing' || value === 'break' || value === 'available') return value
  return null
}

export function normalizeSessionStatus(value: unknown): PoolSessionStatus | null {
  if (value === 'proposed' || value === 'active' || value === 'closed' || value === 'cancelled' || value === 'expired') return value
  return null
}

export function normalizeSessionParticipantState(value: unknown): PoolSessionParticipantState | null {
  if (value === 'proposed' || value === 'accepted' || value === 'declined' || value === 'left') return value
  return null
}

export function clampPoolMembers(value: unknown): number {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return 4
  return Math.max(2, Math.min(4, n))
}

export function clampStudyMinutes(value: unknown, fallback = 50): number {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return fallback
  return Math.max(15, Math.min(180, n))
}

export function hasCompletedCharter(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const answers = raw as Record<string, unknown>
  const required = ['q1', 'q2', 'q3']
  return required.every((key) => typeof answers[key] === 'string' && answers[key]!.toString().trim().length >= 3)
}

export function validateLifecycleTransition(from: PoolState, to: PoolState): boolean {
  if (from === to) return true
  if (from === 'forming' && (to === 'active' || to === 'closed')) return true
  if (from === 'active' && (to === 'resting' || to === 'closed')) return true
  if (from === 'resting' && (to === 'active' || to === 'closed')) return true
  return false
}

export function streakStateForCount(count: number): PoolStreakState {
  if (count >= 7) return 'blaze'
  if (count >= 3) return 'bright'
  if (count >= 1) return 'warm'
  return 'dim'
}

export function isStreakAtRisk(lastActivityDate: string | null | undefined): boolean {
  if (!lastActivityDate) return false
  const last = new Date(`${lastActivityDate}T00:00:00Z`)
  if (Number.isNaN(last.getTime())) return false

  const now = new Date()
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const days = Math.floor((today.getTime() - last.getTime()) / 86400000)
  return days >= 1
}

export function streakBadgeLabel(streak: { count: number; state: PoolStreakState; atRisk: boolean }): string {
  if (streak.atRisk) return 'At risk'
  if (streak.state === 'blaze') return 'Blaze'
  if (streak.state === 'bright') return 'Bright'
  if (streak.state === 'warm') return 'Warm'
  return 'Dim'
}

export function transitionPoolStateFromMembers(poolState: PoolState, activeMembers: number): PoolState {
  if (poolState === 'closed') return 'closed'
  if (activeMembers <= 1) return 'forming'
  if (activeMembers >= 2) return 'active'
  return poolState
}
