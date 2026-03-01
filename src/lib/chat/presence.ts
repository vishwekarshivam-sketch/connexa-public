export const TYPING_TTL_MS = 6000

export function isNightShift(now: Date = new Date()): boolean {
  const hour = now.getHours()
  return hour >= 23 || hour < 1
}

export function typingAlive(untilEpochMs: number, nowEpochMs: number = Date.now()): boolean {
  return untilEpochMs > nowEpochMs
}

export function withTypingExpiry(ttlMs: number = TYPING_TTL_MS): number {
  return Date.now() + ttlMs
}

function hashSeed(seed: string): number {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

function seededFloat(seed: number): number {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

export type StarDot = {
  x: number
  y: number
  size: number
  twinkleSec: number
  baseOpacity: number
}

export function buildConstellationStars(seedKey: string, count = 22): StarDot[] {
  const seedBase = hashSeed(seedKey || 'connexa')
  const stars: StarDot[] = []

  for (let i = 0; i < count; i += 1) {
    const s = seedBase + i * 17
    stars.push({
      x: Math.round(seededFloat(s + 1) * 1000) / 10,
      y: Math.round(seededFloat(s + 2) * 1000) / 10,
      size: seededFloat(s + 3) > 0.6 ? 2 : 1,
      twinkleSec: 1.8 + seededFloat(s + 4) * 2.8,
      baseOpacity: 0.2 + seededFloat(s + 5) * 0.24,
    })
  }

  return stars
}
