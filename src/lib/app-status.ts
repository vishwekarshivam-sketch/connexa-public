export type MatchPool = 'A' | 'B'
export type MatchStatus = 'active' | 'closed'

export type PoolMeta = {
  shortLabel: string
  fullLabel: string
  accentTone: 'rose' | 'sage' | 'neutral'
}

export type MatchStatusMeta = {
  label: string
  subtitle: string
  isInteractive: boolean
}

export type FreezeState = {
  is_frozen: boolean
  freeze_until: string | null
  next_drop_at: string | null
}

export function getPoolMeta(pool: MatchPool): PoolMeta {
  if (pool === 'B') {
    return {
      shortLabel: 'Pool B',
      fullLabel: 'Pool B · Study Partner',
      accentTone: 'sage',
    }
  }
  return {
    shortLabel: 'Pool A',
    fullLabel: 'Pool A · Dating/Friendship',
    accentTone: 'rose',
  }
}

export function getMatchStatusMeta(
  status: MatchStatus,
  closedReason?: string | null,
): MatchStatusMeta {
  if (status === 'closed') {
    return {
      label: 'Closed',
      subtitle: closedReason ? `Closed · ${closedReason}` : 'Closed',
      isInteractive: false,
    }
  }
  return {
    label: 'Active',
    subtitle: 'Open for conversation',
    isInteractive: true,
  }
}

export function getDiscoverFreezeCopy(
  state: FreezeState,
  freezeUntilLabel: string,
  nextDropLabel: string,
): string {
  if (state.is_frozen) {
    return `Swiping/Exploring is frozen until ${freezeUntilLabel || 'Wednesday 12:00 AM IST'}. Spotlight profiles are shown below.`
  }
  return `Next Match Drop: ${nextDropLabel || 'Friday/Saturday 9:00 PM IST'}`
}
