import type { ChatMessageV2 } from '@/lib/chat'

type CompatInput = {
  messages: ChatMessageV2[]
  currentUserId: string
  myInterests: string[]
  otherInterests: string[]
  now?: Date
}

type CompatParts = {
  interest: number
  cadence: number
  recency: number
  mood: number
}

export type CompatResult = {
  score: number
  parts: CompatParts
}

function clamp01(v: number): number {
  if (Number.isNaN(v)) return 0
  return Math.max(0, Math.min(1, v))
}

function normalizeInterests(values: string[]): string[] {
  return values
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
}

function jaccard(a: string[], b: string[]): number {
  const aa = new Set(normalizeInterests(a))
  const bb = new Set(normalizeInterests(b))
  if (aa.size === 0 && bb.size === 0) return 0.5
  const union = new Set([...aa, ...bb]).size
  if (union === 0) return 0.5

  let overlap = 0
  for (const item of aa) {
    if (bb.has(item)) overlap += 1
  }
  return clamp01(overlap / union)
}

function cadenceSymmetry(messages: ChatMessageV2[], currentUserId: string): number {
  const delaysMine: number[] = []
  const delaysOther: number[] = []

  for (let i = 1; i < messages.length; i += 1) {
    const prev = messages[i - 1]
    const next = messages[i]
    if (prev.sender_id === next.sender_id) continue

    const diffMs = Math.max(0, new Date(next.created_at).getTime() - new Date(prev.created_at).getTime())
    if (diffMs <= 0) continue

    if (next.sender_id === currentUserId) delaysMine.push(diffMs)
    else delaysOther.push(diffMs)
  }

  if (delaysMine.length === 0 || delaysOther.length === 0) return 0.5

  const avgMine = delaysMine.reduce((sum, v) => sum + v, 0) / delaysMine.length
  const avgOther = delaysOther.reduce((sum, v) => sum + v, 0) / delaysOther.length
  const ratio = Math.min(avgMine, avgOther) / Math.max(avgMine, avgOther)
  return clamp01(ratio)
}

function recencyFreshness(messages: ChatMessageV2[], now: Date): number {
  if (messages.length === 0) return 0.5
  const latest = messages[messages.length - 1]
  const hours = (now.getTime() - new Date(latest.created_at).getTime()) / (1000 * 60 * 60)
  return clamp01(1 - hours / 72)
}

function moodAlignment(messages: ChatMessageV2[]): number {
  let compared = 0
  let aligned = 0

  for (let i = 1; i < messages.length; i += 1) {
    const prev = messages[i - 1]
    const next = messages[i]
    if (prev.sender_id === next.sender_id) continue
    if (!prev.mood || !next.mood) continue
    compared += 1
    if (prev.mood === next.mood) aligned += 1
  }

  if (compared === 0) return 0.5
  return clamp01(aligned / compared)
}

export function computeCompatibility({
  messages,
  currentUserId,
  myInterests,
  otherInterests,
  now = new Date(),
}: CompatInput): CompatResult {
  const parts: CompatParts = {
    interest: jaccard(myInterests, otherInterests),
    cadence: cadenceSymmetry(messages, currentUserId),
    recency: recencyFreshness(messages, now),
    mood: moodAlignment(messages),
  }

  const scoreRaw =
    40 * parts.interest +
    25 * parts.cadence +
    20 * parts.recency +
    15 * parts.mood

  return {
    score: Math.round(clamp01(scoreRaw / 100) * 100),
    parts,
  }
}
