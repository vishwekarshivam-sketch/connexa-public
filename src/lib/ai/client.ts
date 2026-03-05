import { invokeSupabaseEdgeFunction } from '@/lib/ai/edge'
import { GroqProvider } from '@/lib/ai/providers/groq'
import type {
  AiExecutionMode,
  AiProvider,
  AvatarTraitsInput,
  AvatarTraitsOutput,
  ConversationQualityInput,
  ConversationQualityOutput,
  ModerateTeaInput,
  ModerateTeaOutput,
  RankMatchesInput,
  RankMatchesOutput,
} from '@/lib/ai/types'
import { log } from '@/lib/logger'

const EXECUTION_MODE: AiExecutionMode =
  process.env.AI_EXECUTION_MODE === 'direct' ? 'direct' : 'edge'

const EDGE_FUNCTIONS = {
  moderateTeaContent: 'ai-moderate-tea',
  scoreConversationQuality: 'ai-conversation-quality',
  rankMatches: 'ai-rank-matches',
  generateAvatarTraits: 'ai-avatar-traits',
} as const

let providerSingleton: AiProvider | null = null

function getProvider(): AiProvider {
  if (!providerSingleton) {
    providerSingleton = new GroqProvider()
  }
  return providerSingleton
}

async function withEdgeFallback<TInput, TOutput>(
  method: keyof typeof EDGE_FUNCTIONS,
  input: TInput,
  fallback: () => Promise<TOutput>,
): Promise<TOutput> {
  if (EXECUTION_MODE === 'direct') {
    return fallback()
  }

  try {
    return await invokeSupabaseEdgeFunction<TInput, TOutput>(EDGE_FUNCTIONS[method], input)
  } catch (error) {
    log.warn('ai_edge_fallback_to_direct', {
      method,
      error: error instanceof Error ? error.message : String(error),
    })
    return fallback()
  }
}

export const aiClient = {
  async moderateTeaContent(input: ModerateTeaInput): Promise<ModerateTeaOutput> {
    const provider = getProvider()
    return withEdgeFallback('moderateTeaContent', input, () => provider.moderateTeaContent(input))
  },

  async scoreConversationQuality(input: ConversationQualityInput): Promise<ConversationQualityOutput> {
    const provider = getProvider()
    return withEdgeFallback('scoreConversationQuality', input, () => provider.scoreConversationQuality(input))
  },

  async rankMatches(input: RankMatchesInput): Promise<RankMatchesOutput> {
    const provider = getProvider()
    return withEdgeFallback('rankMatches', input, () => provider.rankMatches(input))
  },

  async generateAvatarTraits(input: AvatarTraitsInput): Promise<AvatarTraitsOutput> {
    const provider = getProvider()
    return withEdgeFallback('generateAvatarTraits', input, () => provider.generateAvatarTraits(input))
  },
}
