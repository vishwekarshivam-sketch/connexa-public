import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { log, SEC, newCorrelationId } from '@/lib/logger'
import { parseUUID } from '@/lib/api-validation'

const VALID_ACTIONS = ['eclipse', 'know', 'react'] as const
const VALID_TONES = ['gold', 'aqua', 'rose', 'lavender', 'sage'] as const

type Action = (typeof VALID_ACTIONS)[number]
type Tone = (typeof VALID_TONES)[number]

type ResonanceMap = Record<Tone, number>

function normalizeResonance(raw: Partial<ResonanceMap>): ResonanceMap {
  const safe: ResonanceMap = {
    gold: Math.max(0, raw.gold ?? 0),
    aqua: Math.max(0, raw.aqua ?? 0),
    rose: Math.max(0, raw.rose ?? 0),
    lavender: Math.max(0, raw.lavender ?? 0),
    sage: Math.max(0, raw.sage ?? 0),
  }
  const total = Object.values(safe).reduce((sum, value) => sum + value, 0)
  if (total <= 0) return { gold: 0, aqua: 0, rose: 0, lavender: 0, sage: 0 }

  const tones = VALID_TONES
  const out: Partial<ResonanceMap> = {}
  let remainder = 100
  for (let i = 0; i < tones.length; i += 1) {
    const tone = tones[i]
    if (i === tones.length - 1) {
      out[tone] = Math.max(0, remainder)
      break
    }
    const pct = Math.round((safe[tone] / total) * 100)
    out[tone] = pct
    remainder -= pct
  }
  return out as ResonanceMap
}

export async function POST(req: Request) {
  const cid = newCorrelationId()

  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      log.security(SEC.AUTH_FAILED, { cid, reason: 'no_session' })
      return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ code: 'BAD_REQUEST', message: 'Invalid JSON body' }, { status: 400 })
    }

    const { post_id, action, tone } = body as Record<string, unknown>
    const parsedPostId = parseUUID(post_id)
    if (!parsedPostId) {
      return NextResponse.json(
        { code: 'INVALID_POST_ID', message: 'post_id must be a valid UUID' },
        { status: 400 },
      )
    }

    if (!VALID_ACTIONS.includes(action as Action)) {
      return NextResponse.json(
        { code: 'INVALID_ACTION', message: 'action must be one of: eclipse, know, react' },
        { status: 400 },
      )
    }

    const typedAction = action as Action

    if (typedAction === 'eclipse') {
      const { data: existing } = await supabase
        .from('tea_eclipses')
        .select('post_id')
        .eq('post_id', parsedPostId)
        .eq('user_id', user.id)
        .maybeSingle()

      if (existing) {
        const { error: deleteError } = await supabase
          .from('tea_eclipses')
          .delete()
          .eq('post_id', parsedPostId)
          .eq('user_id', user.id)
        if (deleteError) {
          return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to remove eclipse' }, { status: 500 })
        }
      } else {
        const { error: insertError } = await supabase
          .from('tea_eclipses')
          .insert({ post_id: parsedPostId, user_id: user.id })
        if (insertError) {
          return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to record eclipse' }, { status: 500 })
        }
      }

      const { count, error: countError } = await supabase
        .from('tea_eclipses')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', parsedPostId)

      if (countError) {
        return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to count eclipses' }, { status: 500 })
      }

      return NextResponse.json({ post_id: parsedPostId, eclipse_count: count ?? 0, eclipsed: !existing }, { status: 200 })
    }

    if (typedAction === 'know') {
      const { error: insertError } = await supabase
        .from('tea_knows')
        .upsert(
          { post_id: parsedPostId, user_id: user.id },
          { onConflict: 'post_id,user_id', ignoreDuplicates: true },
        )

      if (insertError) {
        return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to record know claim' }, { status: 500 })
      }

      const { count, error: countError } = await supabase
        .from('tea_knows')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', parsedPostId)

      if (countError) {
        return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to count know claims' }, { status: 500 })
      }

      return NextResponse.json({ post_id: parsedPostId, know_count: count ?? 0, known: true }, { status: 200 })
    }

    if (!VALID_TONES.includes(tone as Tone)) {
      return NextResponse.json(
        { code: 'INVALID_TONE', message: 'tone must be one of: gold, aqua, rose, lavender, sage' },
        { status: 400 },
      )
    }

    const typedTone = tone as Tone
    const { error: upsertError } = await supabase
      .from('tea_resonance_votes')
      .upsert(
        { post_id: parsedPostId, user_id: user.id, tone: typedTone },
        { onConflict: 'post_id,user_id' },
      )

    if (upsertError) {
      return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to record resonance vote' }, { status: 500 })
    }

    const { data: votes, error: votesError } = await supabase
      .from('tea_resonance_votes')
      .select('tone')
      .eq('post_id', parsedPostId)

    if (votesError) {
      return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to aggregate resonance' }, { status: 500 })
    }

    const counts: ResonanceMap = { gold: 0, aqua: 0, rose: 0, lavender: 0, sage: 0 }
    for (const vote of (votes || []) as { tone: Tone }[]) {
      counts[vote.tone] += 1
    }

    return NextResponse.json(
      {
        post_id: parsedPostId,
        tone: typedTone,
        resonance: normalizeResonance(counts),
      },
      { status: 200 },
    )
  } catch (err) {
    log.error('tea_interact_unhandled', err, { cid })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 })
  }
}
