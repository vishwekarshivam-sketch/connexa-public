import { NextResponse } from 'next/server'
import { requireChatContext, requireChatMatchParticipant } from '@/lib/chat/server'

const MAX_BYTES = 5 * 1024 * 1024
const MAX_DURATION_MS = 180_000
const MIN_DURATION_MS = 500
const WAVEFORM_BARS = 48
const ALLOWED_MIME_TYPES = new Set(['audio/webm', 'audio/ogg'])

function normalizeWaveform(input: unknown): number[] | null {
  if (!Array.isArray(input) || input.length !== WAVEFORM_BARS) return null
  const values = input.map((item) => Number(item))
  if (values.some((item) => !Number.isFinite(item))) return null
  return values.map((item) => Math.max(0, Math.min(1, Number(item.toFixed(4)))))
}

export async function POST(request: Request) {
  const auth = await requireChatContext()
  if (auth.error || !auth.context) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json().catch(() => null) as {
    matchId?: string
    mimeType?: string
    durationMs?: number
    bytes?: number
    waveform?: number[]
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

  const mimeType = String(body?.mimeType || '').trim().toLowerCase()
  const durationMs = Number(body?.durationMs)
  const bytes = Number(body?.bytes)
  const waveform = normalizeWaveform(body?.waveform)

  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return NextResponse.json({ error: 'Unsupported mimeType' }, { status: 400 })
  }
  if (!Number.isFinite(durationMs) || durationMs < MIN_DURATION_MS || durationMs > MAX_DURATION_MS) {
    return NextResponse.json({ error: 'durationMs must be between 500 and 180000' }, { status: 400 })
  }
  if (!Number.isFinite(bytes) || bytes <= 0 || bytes > MAX_BYTES) {
    return NextResponse.json({ error: 'bytes must be between 1 and 5242880' }, { status: 400 })
  }
  if (!waveform) {
    return NextResponse.json({ error: 'waveform must be an array of exactly 48 numeric buckets' }, { status: 400 })
  }

  const objectId = crypto.randomUUID()
  const storagePath = `match/${matchCheck.matchId}/${objectId}.webm`
  const { data, error } = await auth.context.admin.storage
    .from('chat-voice-notes')
    .createSignedUploadUrl(storagePath)

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: error?.message || 'Could not create upload URL' }, { status: 500 })
  }

  return NextResponse.json({
    uploadUrl: data.signedUrl,
    uploadToken: data.token,
    storagePath,
    expiresIn: 7200,
    waveform,
  }, { status: 200 })
}
