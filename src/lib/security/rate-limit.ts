type Bucket = {
  count: number
  resetAt: number
}

type RateLimitConfig = {
  key: string
  limit: number
  windowMs: number
}

type RateLimitResult = {
  ok: boolean
  remaining: number
  retryAfterSec: number
}

const RATE_LIMIT_STATE = globalThis as typeof globalThis & {
  __connexaRateLimitStore?: Map<string, Bucket>
}

function store() {
  if (!RATE_LIMIT_STATE.__connexaRateLimitStore) {
    RATE_LIMIT_STATE.__connexaRateLimitStore = new Map<string, Bucket>()
  }
  return RATE_LIMIT_STATE.__connexaRateLimitStore
}

function now() {
  return Date.now()
}

function gc(current: number) {
  const map = store()
  for (const [bucketKey, bucket] of map.entries()) {
    if (bucket.resetAt <= current) {
      map.delete(bucketKey)
    }
  }
}

export function checkRateLimit(config: RateLimitConfig): RateLimitResult {
  const current = now()
  gc(current)

  const map = store()
  const existing = map.get(config.key)

  if (!existing || existing.resetAt <= current) {
    map.set(config.key, {
      count: 1,
      resetAt: current + config.windowMs,
    })
    return {
      ok: true,
      remaining: Math.max(0, config.limit - 1),
      retryAfterSec: Math.ceil(config.windowMs / 1000),
    }
  }

  if (existing.count >= config.limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - current) / 1000)),
    }
  }

  existing.count += 1
  map.set(config.key, existing)
  return {
    ok: true,
    remaining: Math.max(0, config.limit - existing.count),
    retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - current) / 1000)),
  }
}
