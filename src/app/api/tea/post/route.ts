import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { log, SEC, newCorrelationId } from '@/lib/logger'
import { checkUserBanned, evaluateAndWriteStrike } from '@/lib/moderation/strikes'
import { moderateTeaContent } from '@/lib/ai/services/moderation'

const VALID_MEDIA_TYPES = ['image', 'gif'] as const
type MediaType = (typeof VALID_MEDIA_TYPES)[number]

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

    const { content, is_anonymous, media_url, media_type } = body as Record<string, unknown>

    if (typeof content !== 'string' || content.trim().length === 0) {
      return NextResponse.json(
        { code: 'INVALID_CONTENT', message: 'content must be a non-empty string' },
        { status: 400 },
      )
    }

    if (media_type !== undefined && !VALID_MEDIA_TYPES.includes(media_type as MediaType)) {
      return NextResponse.json(
        { code: 'INVALID_MEDIA_TYPE', message: 'media_type must be "image" or "gif"' },
        { status: 400 },
      )
    }

    const banned = await checkUserBanned(user.id, supabase)
    if (banned) {
      log.security(SEC.FORBIDDEN, { cid, userId: user.id, reason: 'user_banned' })
      return NextResponse.json({ code: 'BANNED', message: 'User is banned' }, { status: 403 })
    }

    const insertData: Record<string, unknown> = {
      author_id: user.id,
      is_anonymous: is_anonymous === true,
      content: content.trim(),
    }
    if (media_url !== undefined) insertData.media_url = media_url
    if (media_type !== undefined) insertData.media_type = media_type

    const moderation = await moderateTeaContent({
      text: content.trim(),
      mediaType: media_type as MediaType | undefined,
      mediaUrl: typeof media_url === 'string' ? media_url : undefined,
      userId: user.id,
    })

    if (moderation.verdict === 'block') {
      const strike = await evaluateAndWriteStrike(user.id, moderation.reason, supabase)
      log.security(SEC.FORBIDDEN, {
        cid,
        userId: user.id,
        reason: 'tea_post_blocked_by_moderation',
        moderationReason: moderation.reason,
        strike,
      })
      return NextResponse.json(
        {
          code: 'MODERATION_BLOCKED',
          message: 'Post blocked by moderation policy',
          moderation: {
            verdict: moderation.verdict,
            reason: moderation.reason,
            categories: moderation.categories,
          },
          strike,
        },
        { status: 422 },
      )
    }

    insertData.status = moderation.verdict === 'review' ? 'pending' : 'active'

    const { data, error: insertError } = await supabase
      .from('tea_posts')
      .insert(insertData)
      .select()
      .single()

    if (insertError) {
      log.error('tea_post_insert_failed', insertError, { cid, userId: user.id })
      return NextResponse.json({ code: 'DB_ERROR', message: 'Failed to create post' }, { status: 500 })
    }

    log.info('tea_post_created', {
      cid,
      userId: user.id,
      postId: data.id,
      moderationVerdict: moderation.verdict,
      moderationProvider: moderation.meta.provider,
      moderationModel: moderation.meta.model,
    })
    return NextResponse.json(data, { status: 201 })
  } catch (err) {
    log.error('tea_post_unhandled', err, { cid })
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 })
  }
}
