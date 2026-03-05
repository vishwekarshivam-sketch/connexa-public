export type AiProviderName = 'groq'

export type AiExecutionMode = 'direct' | 'edge'

export type AiMeta = {
  provider: AiProviderName | 'edge-function'
  model: string
  latencyMs: number
  executionMode: AiExecutionMode
}

export type ModerationVerdict = 'allow' | 'review' | 'block'

export type ModerateTeaInput = {
  text: string
  mediaType?: 'image' | 'gif'
  mediaUrl?: string
  userId: string
}

export type ModerateTeaOutput = {
  verdict: ModerationVerdict
  reason: string
  categories: string[]
  confidence: number
  meta: AiMeta
}

export type ConversationQualityInput = {
  matchId: string
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>
}

export type ConversationQualityOutput = {
  score: number
  unlockEligible: boolean
  reason: string
  meta: AiMeta
}

export type RankMatchCandidate = {
  userId: string
  profileSignals: Record<string, unknown>
  behavioralSignals?: Record<string, unknown>
}

export type RankMatchesInput = {
  requesterId: string
  aiConsent: boolean
  candidates: RankMatchCandidate[]
}

export type RankedMatch = {
  userId: string
  score: number
  reason: string
}

export type RankMatchesOutput = {
  rankings: RankedMatch[]
  usedFallback: boolean
  meta: AiMeta
}

export type AvatarTraitsInput = {
  userId: string
  prompt: string
  preset?: string
}

export type AvatarTraitsOutput = {
  traits: Record<string, unknown>
  usedFallbackPreset: boolean
  meta: AiMeta
}

export interface AiProvider {
  readonly name: AiProviderName
  moderateTeaContent(input: ModerateTeaInput): Promise<ModerateTeaOutput>
  scoreConversationQuality(input: ConversationQualityInput): Promise<ConversationQualityOutput>
  rankMatches(input: RankMatchesInput): Promise<RankMatchesOutput>
  generateAvatarTraits(input: AvatarTraitsInput): Promise<AvatarTraitsOutput>
}
