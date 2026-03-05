import { NextResponse } from 'next/server'
import { requireChatContext, requireChatMatchParticipant } from '@/lib/chat/server'
import { scoreConversationQuality } from '@/lib/ai/services/conversation-quality'

const MIN_MESSAGES_FOR_QUALITY = 8
const UNLOCK_THRESHOLD = 0.72

type MatchRevealStateRow = {
  route_reveal_state: 'locked' | 'unlocked'
}

type MessageRow = {
  sender_id: string
  content: string
}

export async function POST(request: Request) {
  const auth = await requireChatContext()
  if (auth.error || !auth.context) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json().catch(() => null)) as { matchId?: string } | null
  const matchCheck = await requireChatMatchParticipant(auth.context, body?.matchId)

  if (matchCheck.error === 'matchId must be a valid UUID') {
    return NextResponse.json({ error: matchCheck.error }, { status: 400 })
  }
  if (matchCheck.error === 'Match not found') {
    return NextResponse.json({ error: matchCheck.error }, { status: 404 })
  }
  if (matchCheck.error || !matchCheck.matchId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { data: revealState, error: revealError } = await auth.context.admin
    .from('matches')
    .select('route_reveal_state')
    .eq('id', matchCheck.matchId)
    .maybeSingle<MatchRevealStateRow>()

  if (revealError) {
    return NextResponse.json({ error: revealError.message }, { status: 500 })
  }

  if (revealState?.route_reveal_state === 'unlocked') {
    return NextResponse.json({
      routeRevealState: 'unlocked',
      unlockEligible: true,
      score: 1,
      reason: 'already_unlocked',
    })
  }

  const { data: messageRows, error: messageError } = await auth.context.admin
    .from('messages')
    .select('sender_id, content')
    .eq('match_id', matchCheck.matchId)
    .order('created_at', { ascending: false })
    .limit(30)

  if (messageError) {
    return NextResponse.json({ error: messageError.message }, { status: 500 })
  }

  const messages = ((messageRows || []) as MessageRow[])
    .reverse()
    .map((message) => ({
      role: message.sender_id === auth.context.userId ? 'user' as const : 'assistant' as const,
      content: message.content,
    }))

  if (messages.length < MIN_MESSAGES_FOR_QUALITY) {
    return NextResponse.json({
      routeRevealState: 'locked',
      unlockEligible: false,
      score: 0,
      reason: 'insufficient_message_history',
    })
  }

  const quality = await scoreConversationQuality({
    matchId: matchCheck.matchId,
    messages,
  })

  const shouldUnlock = quality.unlockEligible && quality.score >= UNLOCK_THRESHOLD

  if (shouldUnlock) {
    const { error: updateError } = await auth.context.admin
      .from('matches')
      .update({
        route_reveal_state: 'unlocked',
        route_reveal_unlocked_at: new Date().toISOString(),
      })
      .eq('id', matchCheck.matchId)
      .eq('route_reveal_state', 'locked')

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }
  }

  return NextResponse.json({
    routeRevealState: shouldUnlock ? 'unlocked' : 'locked',
    unlockEligible: quality.unlockEligible,
    score: quality.score,
    reason: quality.reason,
    model: quality.meta.model,
    provider: quality.meta.provider,
  })
}
