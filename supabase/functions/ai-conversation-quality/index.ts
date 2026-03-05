// @ts-nocheck
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL = Deno.env.get('GROQ_MODEL') || 'llama-3.3-70b-versatile'

serve(async (request) => {
  const apiKey = Deno.env.get('GROQ_API_KEY')
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Missing GROQ_API_KEY' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const body = await request.json().catch(() => null)
  if (!body || !Array.isArray(body.messages)) {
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
          content: 'Return JSON only: score(0..1), unlockEligible(boolean), reason(string).',
        },
        {
          role: 'user',
          content: `Assess chat quality for safety and reciprocity. messages=${JSON.stringify(body.messages.slice(-30))}`,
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

  const score = typeof parsed.score === 'number' ? Math.max(0, Math.min(1, parsed.score)) : 0

  return new Response(
    JSON.stringify({
      score,
      unlockEligible: typeof parsed.unlockEligible === 'boolean' ? parsed.unlockEligible : score >= 0.7,
      reason: typeof parsed.reason === 'string' ? parsed.reason : 'edge_scored',
      meta: {
        provider: 'edge-function',
        model: MODEL,
        latencyMs: Date.now() - startedAt,
        executionMode: 'edge',
      },
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  )
})
