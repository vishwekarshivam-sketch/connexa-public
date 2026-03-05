import type { AnchorSummary, ChatMessageV2, EntropyState } from '@/lib/chat'
import { isVoiceMessage, voiceDurationLabel, asVoiceSignalMeta } from '@/lib/chat'

const QUIET_HOURS = 48

function latestUnansweredDoubt(messages: ChatMessageV2[], currentUserId: string) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i]
    if (message.signal_type !== 'doubt' || message.sender_id === currentUserId) continue
    const answered = messages.slice(i + 1).some((next) => next.sender_id === currentUserId)
    if (!answered) return message
  }
  return null
}

function previewForMessage(message: ChatMessageV2 | null | undefined) {
  if (!message) return null
  if (isVoiceMessage(message)) {
    const meta = asVoiceSignalMeta(message.signal_meta)
    return `Voice note${meta ? ` · ${voiceDurationLabel(meta.duration_ms)}` : ''}`
  }
  return message.content.trim() || null
}

function pushCandidate(list: string[], next: string | null) {
  if (!next) return
  if (list.includes(next)) return
  list.push(next)
}

export function buildEntropyState(input: {
  messages: ChatMessageV2[]
  anchors: AnchorSummary[]
  currentUserId: string
  sharedInterests: string[]
  studyTopic?: string | null
  matchStatus: 'active' | 'closed'
}): EntropyState {
  const latest = input.messages[input.messages.length - 1] || null
  if (!latest || input.matchStatus === 'closed') {
    return { isQuiet: false, quietSinceHours: 0, starterCandidates: [] }
  }

  const quietSinceHours = Math.floor((Date.now() - new Date(latest.created_at).getTime()) / (60 * 60 * 1000))
  if (quietSinceHours < QUIET_HOURS) {
    return { isQuiet: false, quietSinceHours, starterCandidates: [] }
  }
  if (latest.sender_id === input.currentUserId) {
    return { isQuiet: false, quietSinceHours, starterCandidates: [] }
  }

  const starters: string[] = []
  const latestAnchor = input.anchors[0]
  const unansweredDoubt = latestUnansweredDoubt(input.messages, input.currentUserId)

  pushCandidate(
    starters,
    latestAnchor ? `Still thinking about “${latestAnchor.preview}” earlier. What happened after that?` : null,
  )
  pushCandidate(
    starters,
    unansweredDoubt ? `You mentioned: “${previewForMessage(unansweredDoubt)}”. Want to pick that back up?` : null,
  )
  pushCandidate(
    starters,
    input.sharedInterests[0] ? `Saw something that reminded me of your ${input.sharedInterests[0]} take. What are you into lately?` : null,
  )
  pushCandidate(
    starters,
    input.studyTopic ? `Want to restart the orbit with ${input.studyTopic} for 25 minutes this week?` : null,
  )
  pushCandidate(starters, 'This thread has been quiet. Want to trade one small update from your week?')
  pushCandidate(starters, 'Random pulse: what has had your attention lately?')

  return {
    isQuiet: true,
    quietSinceHours,
    starterCandidates: starters.slice(0, 3),
  }
}
