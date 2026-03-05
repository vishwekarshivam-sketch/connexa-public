import { aiClient } from '@/lib/ai/client'

export async function scoreConversationQuality(input: {
  matchId: string
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>
}) {
  try {
    return await aiClient.scoreConversationQuality(input)
  } catch {
    return {
      score: 0,
      unlockEligible: false,
      reason: 'fallback_keep_locked',
      meta: {
        provider: 'edge-function' as const,
        model: 'fallback-lock-policy',
        latencyMs: 0,
        executionMode: 'edge' as const,
      },
    }
  }
}
