import { NextResponse } from 'next/server'
import { ensureVoiceStoragePath, requireChatContext, requireChatMatchParticipant } from '@/lib/chat/server'

export async function POST(request: Request) {
  const auth = await requireChatContext()
  if (auth.error || !auth.context) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json().catch(() => null) as {
    matchId?: string
    storagePath?: string
  } | null

  const matchCheck = await requireChatMatchParticipant(auth.context, body?.matchId)
  if (matchCheck.error === 'matchId must be a valid UUID') {
    return NextResponse.json({ error: matchCheck.error }, { status: 400 })
  }
  if (matchCheck.error === 'Match not found') {
    return NextResponse.json({ error: matchCheck.error }, { status: 404 })
  }
  if (matchCheck.error) {
    return NextResponse.json({ error: matchCheck.error }, { status: 403 })
  }

  const storagePath = String(body?.storagePath || '')
  if (!ensureVoiceStoragePath(matchCheck.matchId!, storagePath)) {
    return NextResponse.json({ error: 'Invalid storagePath' }, { status: 400 })
  }

  const { data, error } = await auth.context.admin.storage
    .from('chat-voice-notes')
    .createSignedUrl(storagePath, 60)

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: error?.message || 'Could not create playback URL' }, { status: 500 })
  }

  return NextResponse.json({ playbackUrl: data.signedUrl, expiresIn: 60 }, { status: 200 })
}
