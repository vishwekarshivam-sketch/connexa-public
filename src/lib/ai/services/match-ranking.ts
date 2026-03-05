import { aiClient } from '@/lib/ai/client'

export async function rankMatches(input: {
  requesterId: string
  aiConsent: boolean
  candidates: Array<{ userId: string; profileSignals: Record<string, unknown>; behavioralSignals?: Record<string, unknown> }>
}) {
  if (!input.aiConsent) {
    return {
      rankings: input.candidates.map((candidate, index) => ({
        userId: candidate.userId,
        score: Math.max(0, 1 - index * 0.01),
        reason: 'manual_fallback_due_to_no_consent',
      })),
      usedFallback: true,
      meta: {
        provider: 'edge-function' as const,
        model: 'manual-consent-fallback',
        latencyMs: 0,
        executionMode: 'edge' as const,
      },
    }
  }

  try {
    return await aiClient.rankMatches(input)
  } catch {
    return {
      rankings: input.candidates.map((candidate, index) => ({
        userId: candidate.userId,
        score: Math.max(0, 1 - index * 0.01),
        reason: 'manual_fallback_due_to_failure',
      })),
      usedFallback: true,
      meta: {
        provider: 'edge-function' as const,
        model: 'manual-failure-fallback',
        latencyMs: 0,
        executionMode: 'edge' as const,
      },
    }
  }
}
