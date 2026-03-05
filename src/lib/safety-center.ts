export type SafetyModerationStatus = 'Clear' | 'Monitoring'

export type MatchLite = {
  id: string
  user1: string
  user2: string
  pool: 'A' | 'B'
}

export type ProfileNameLite = {
  id: string
  name: string | null
}

export type MutedConversation = {
  matchId: string
  name: string
  pool: 'A' | 'B'
}

export function deriveModerationStatus(reportCount: number): SafetyModerationStatus {
  return reportCount > 0 ? 'Monitoring' : 'Clear'
}

export function buildMutedConversations(
  currentUserId: string,
  matches: MatchLite[],
  profiles: ProfileNameLite[],
): MutedConversation[] {
  const nameById = new Map(
    profiles.map((profile) => [profile.id, profile.name?.trim() || 'Muted match']),
  )

  return matches.map((match) => {
    const otherUserId = match.user1 === currentUserId ? match.user2 : match.user1
    return {
      matchId: match.id,
      pool: match.pool,
      name: nameById.get(otherUserId) || 'Muted match',
    }
  })
}
