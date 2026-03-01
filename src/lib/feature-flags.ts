export function isTruthyEnv(value: string | undefined): boolean {
  if (!value) return false
  const normalized = value.trim().toLowerCase()
  return normalized === '1' || normalized === 'true' || normalized === 'yes' || normalized === 'on'
}

function parseRolloutPercent(raw: string | undefined): number | null {
  if (!raw) return null
  const n = Number(raw)
  if (!Number.isFinite(n)) return null
  return Math.max(0, Math.min(100, Math.floor(n)))
}

function parseAllowlist(raw: string | undefined): Set<string> {
  if (!raw) return new Set()
  return new Set(
    raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  )
}

export function isPoolBV2GloballyEnabled(): boolean {
  const raw = process.env.NEXT_PUBLIC_POOL_B_V2_ENABLED
  // Default to enabled if the flag is absent to avoid accidental lockout in previews.
  if (raw === undefined || raw === null || raw.trim() === '') return true
  return isTruthyEnv(raw)
}

function rolloutBucket(userId: string): number {
  let hash = 5381
  for (let i = 0; i < userId.length; i += 1) {
    hash = ((hash << 5) + hash) + userId.charCodeAt(i)
  }
  return Math.abs(hash) % 100
}

export function isPoolBV2EnabledForUser(userId: string | null | undefined): boolean {
  // Preview/dev should not be blocked by rollout flags.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') return true

  if (!isPoolBV2GloballyEnabled()) return false
  if (!userId) return false

  const serverAllowlist = parseAllowlist(process.env.POOL_B_V2_ALLOWLIST)
  if (serverAllowlist.has(userId)) return true

  const rolloutPercent = parseRolloutPercent(process.env.POOL_B_V2_ROLLOUT_PERCENT)

  // Backward compatibility: if no rollout is configured, preserve old behavior.
  if (rolloutPercent === null) {
    if (serverAllowlist.size === 0) return true
    return false
  }

  if (rolloutPercent >= 100) return true
  if (rolloutPercent <= 0) return false

  return rolloutBucket(userId) < rolloutPercent
}
