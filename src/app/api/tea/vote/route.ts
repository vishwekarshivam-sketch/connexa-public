import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { log, SEC, newCorrelationId } from '@/lib/logger'
import { parseUUID } from '@/lib/api-validation'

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

    const { post_id, vote } = body as Record<string, unknown>

    const parsedPostId = parseUUID(post_id)
    if (!parsedPostId) {
      return NextResponse.json(
        { code: 'INVALID_POST_ID', message: 'post_id must be a valid UUID' },
        { status: 400 },
      )
    }

    if (vote !== 1) {
      return NextResponse.json(
        { code: 'INVALID_VOTE', message: 'vote must be 1' },
        { status: 400 },
      )
    }

    // Upsert — conflict on (post_id, user_id) → do nothing (idempotent)
    const { error: upsertError } = await supabase
      .from('tea_votes')
      .upsert(
        { post_id: parsedPostId, user_id: user.id, vote: 1 },
        { onConflict: 'post_id,user_id', ignoreDuplicates: true },
      )

    if (upsertError) {
      log.error('tea_vote_upsert_failed', upsertError, { cid, userId: user.id, postId: parsedPostId })
      return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to record vote' }, { status: 500 })
    }

    // Count total votes for this post
    const { count, error: countError } = await supabase
      .from('tea_votes')
      .select('*', { count: 'exact', head: true })
      .eq('post_id', parsedPostId)

    if (countError) {
      log.error('tea_vote_count_failed', countError, { cid, postId: parsedPostId })
      return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to count votes' }, { status: 500 })
    }

    const newHotScore = count ?? 0

    // Update hot_score on the post
    const { data: updated, error: updateError } = await supabase
      .from('tea_posts')
      .update({ hot_score: newHotScore })
      .eq('id', parsedPostId)
      .eq('status', 'active')
      .select('hot_score')
      .maybeSingle()

    if (updateError) {
      log.error('tea_vote_score_update_failed', updateError, { cid, postId: parsedPostId })
      return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to update hot score' }, { status: 500 })
    }

    return NextResponse.json(
      { post_id: parsedPostId, hot_score: updated?.hot_score ?? newHotScore },
      { status: 200 },
    )
  } catch (err) {
    log.error('tea_vote_unhandled', err, { cid })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 })
  }
}
