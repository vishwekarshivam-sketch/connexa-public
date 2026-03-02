export function matchDropDedupeKey(matchId: string, userId: string) {
  return `match_drop:${matchId}:${userId}`
}

export function poolBMatchDedupeKey(matchId: string, userId: string) {
  return `pool_b_match:${matchId}:${userId}`
}

export function messageInAppDedupeKey(messageId: number, userId: string) {
  return `new_message:${messageId}:${userId}`
}

export function batchHourBucket(at: string | Date) {
  const value = typeof at === 'string' ? new Date(at) : at
  return value.toISOString().slice(0, 13)
}

export function messagePushBatchKey(matchId: string, recipientUserId: string, senderUserId: string, at: string | Date) {
  return `msgbatch:${matchId}:${recipientUserId}:${senderUserId}:${batchHourBucket(at)}`
}
