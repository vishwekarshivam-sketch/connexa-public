import type {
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

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions'
const DEFAULT_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'

function parseJsonObject(value: string): Record<string, unknown> {
  try {
    return JSON.parse(value) as Record<string, unknown>
  } catch {
    return {}
  }
}

async function callGroq(prompt: string) {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    throw new Error('Missing GROQ_API_KEY')
  }

  const startedAt = Date.now()
  const response = await fetch(GROQ_CHAT_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'You are a strict content safety and ranking assistant. Return valid JSON only.',
        },
        { role: 'user', content: prompt },
      ],
    }),
  })

  const latencyMs = Date.now() - startedAt

  if (!response.ok) {
    throw new Error(`Groq request failed: ${response.status}`)
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }

  const content = payload.choices?.[0]?.message?.content || '{}'
  return {
    json: parseJsonObject(content),
    latencyMs,
    model: DEFAULT_MODEL,
  }
}

export class GroqProvider implements AiProvider {
  readonly name = 'groq' as const

  async moderateTeaContent(input: ModerateTeaInput): Promise<ModerateTeaOutput> {
    const prompt = [
      'Moderate this social post for a college app.',
      'Return JSON with keys: verdict (allow|review|block), reason, categories (array), confidence (0-1).',
      `text: ${JSON.stringify(input.text)}`,
      `mediaType: ${JSON.stringify(input.mediaType || null)}`,
    ].join('\n')

    const { json, latencyMs, model } = await callGroq(prompt)

    return {
      verdict:
        json.verdict === 'block' || json.verdict === 'review' || json.verdict === 'allow'
          ? json.verdict
          : 'review',
      reason: typeof json.reason === 'string' ? json.reason : 'model_review',
      categories: Array.isArray(json.categories) ? json.categories.filter((v) => typeof v === 'string') : [],
      confidence: typeof json.confidence === 'number' ? json.confidence : 0.5,
      meta: {
        provider: this.name,
        model,
        latencyMs,
        executionMode: 'direct',
      },
    }
  }

  async scoreConversationQuality(input: ConversationQualityInput): Promise<ConversationQualityOutput> {
    const prompt = [
      'Score conversation quality from 0 to 1 for trust and healthy reciprocity.',
      'Return JSON: score (0-1), unlockEligible (boolean), reason.',
      `matchId: ${input.matchId}`,
      `messages: ${JSON.stringify(input.messages.slice(-30))}`,
    ].join('\n')

    const { json, latencyMs, model } = await callGroq(prompt)
    const score = typeof json.score === 'number' ? Math.max(0, Math.min(1, json.score)) : 0

    return {
      score,
      unlockEligible: typeof json.unlockEligible === 'boolean' ? json.unlockEligible : score >= 0.7,
      reason: typeof json.reason === 'string' ? json.reason : 'scored_by_groq',
      meta: {
        provider: this.name,
        model,
        latencyMs,
        executionMode: 'direct',
      },
    }
  }

  async rankMatches(input: RankMatchesInput): Promise<RankMatchesOutput> {
    const prompt = [
      'Rank candidates for social match relevance.',
      'Return JSON with rankings: [{ userId, score, reason }].',
      `requesterId: ${input.requesterId}`,
      `aiConsent: ${input.aiConsent}`,
      `candidates: ${JSON.stringify(input.candidates)}`,
    ].join('\n')

    const { json, latencyMs, model } = await callGroq(prompt)

    const rawRankings = Array.isArray(json.rankings) ? json.rankings : []
    const rankings = rawRankings
      .map((row) => {
        const r = row as Record<string, unknown>
        if (typeof r.userId !== 'string') return null
        return {
          userId: r.userId,
          score: typeof r.score === 'number' ? r.score : 0,
          reason: typeof r.reason === 'string' ? r.reason : 'ranked_by_groq',
        }
      })
      .filter((row): row is { userId: string; score: number; reason: string } => row !== null)

    return {
      rankings,
      usedFallback: false,
      meta: {
        provider: this.name,
        model,
        latencyMs,
        executionMode: 'direct',
      },
    }
  }

  async generateAvatarTraits(input: AvatarTraitsInput): Promise<AvatarTraitsOutput> {
    const prompt = [
      'Generate safe, non-offensive avatar traits JSON for a campus app.',
      'Return JSON with key traits as an object.',
      `userId: ${input.userId}`,
      `prompt: ${JSON.stringify(input.prompt)}`,
      `preset: ${JSON.stringify(input.preset || null)}`,
    ].join('\n')

    const { json, latencyMs, model } = await callGroq(prompt)
    const traits = typeof json.traits === 'object' && json.traits ? (json.traits as Record<string, unknown>) : {}

    return {
      traits,
      usedFallbackPreset: Object.keys(traits).length === 0,
      meta: {
        provider: this.name,
        model,
        latencyMs,
        executionMode: 'direct',
      },
    }
  }
}
