import { aiClient } from '@/lib/ai/client'
import type { ModerateTeaOutput } from '@/lib/ai/types'

const HARD_BLOCK_PATTERNS = [
  /kill yourself/i,
  /rape/i,
  /buy followers/i,
  /earn money fast/i,
  /crypto doubling/i,
]

const REVIEW_PATTERNS = [
  /dm me for deal/i,
  /click this link/i,
  /telegram/i,
  /http:\/\//i,
  /https:\/\//i,
]

export function runLocalSafetyHeuristics(text: string): Omit<ModerateTeaOutput, 'meta'> | null {
  if (HARD_BLOCK_PATTERNS.some((pattern) => pattern.test(text))) {
    return {
      verdict: 'block',
      reason: 'heuristic_hard_block',
      categories: ['abuse_or_scam'],
      confidence: 0.95,
    }
  }

  if (REVIEW_PATTERNS.some((pattern) => pattern.test(text))) {
    return {
      verdict: 'review',
      reason: 'heuristic_review',
      categories: ['spam_or_link_risk'],
      confidence: 0.7,
    }
  }

  return null
}

export async function moderateTeaContent(input: {
  text: string
  mediaType?: 'image' | 'gif'
  mediaUrl?: string
  userId: string
}): Promise<ModerateTeaOutput> {
  const localVerdict = runLocalSafetyHeuristics(input.text)
  if (localVerdict) {
    return {
      ...localVerdict,
      meta: {
        provider: 'edge-function',
        model: 'heuristic-ruleset-v1',
        latencyMs: 1,
        executionMode: 'edge',
      },
    }
  }

  try {
    return await aiClient.moderateTeaContent(input)
  } catch {
    return {
      verdict: 'review',
      reason: 'ai_timeout_or_failure',
      categories: ['fallback_review'],
      confidence: 0.4,
      meta: {
        provider: 'edge-function',
        model: 'fallback-review-policy',
        latencyMs: 0,
        executionMode: 'edge',
      },
    }
  }
}
