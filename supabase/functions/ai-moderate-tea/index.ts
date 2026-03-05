// @ts-nocheck
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL = Deno.env.get('GROQ_MODEL') || 'llama-3.3-70b-versatile'

serve(async (request) => {
  try {
    const apiKey = Deno.env.get('GROQ_API_KEY')
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'Missing GROQ_API_KEY' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const body = await request.json().catch(() => null)
    if (!body || typeof body.text !== 'string') {
      return new Response(JSON.stringify({ error: 'Invalid payload' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const startedAt = Date.now()
    const response = await fetch(GROQ_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'Return JSON only with verdict (allow|review|block), reason, categories[], confidence(0..1).',
          },
          {
            role: 'user',
            content: `Moderate this campus social post:\ntext=${JSON.stringify(body.text)}\nmediaType=${JSON.stringify(body.mediaType || null)}`,
          },
        ],
      }),
    })

    if (!response.ok) {
      return new Response(JSON.stringify({ error: `Groq error ${response.status}` }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const payload = await response.json()
    const raw = payload?.choices?.[0]?.message?.content || '{}'

    let parsed = {}
    try {
      parsed = JSON.parse(raw)
    } catch {
      parsed = {}
    }

    const verdict = parsed.verdict === 'allow' || parsed.verdict === 'review' || parsed.verdict === 'block'
      ? parsed.verdict
      : 'review'

    return new Response(
      JSON.stringify({
        verdict,
        reason: typeof parsed.reason === 'string' ? parsed.reason : 'edge_moderation_review',
        categories: Array.isArray(parsed.categories) ? parsed.categories : [],
        confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.5,
        meta: {
          provider: 'edge-function',
          model: MODEL,
          latencyMs: Date.now() - startedAt,
          executionMode: 'edge',
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )
  } catch {
    return new Response(
      JSON.stringify({
        verdict: 'review',
        reason: 'edge_function_failure',
        categories: ['fallback_review'],
        confidence: 0.4,
        meta: {
          provider: 'edge-function',
          model: 'fallback-review-policy',
          latencyMs: 0,
          executionMode: 'edge',
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )
  }
})
