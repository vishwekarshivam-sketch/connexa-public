import { aiClient } from '@/lib/ai/client'

export async function generateAvatarTraits(input: {
  userId: string
  prompt: string
  preset?: string
}) {
  try {
    return await aiClient.generateAvatarTraits(input)
  } catch {
    return {
      traits: {
        preset: input.preset || 'classic',
        fallback: true,
      },
      usedFallbackPreset: true,
      meta: {
        provider: 'edge-function' as const,
        model: 'preset-fallback',
        latencyMs: 0,
        executionMode: 'edge' as const,
      },
    }
  }
}
