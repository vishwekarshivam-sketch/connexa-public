/**
 * Shared server-side validation helpers for API routes.
 * Keep this file free of framework imports — pure TS only.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Returns true if the value is a well-formed UUID v4-style string. */
export function isValidUUID(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value)
}

/**
 * Returns the value if it's a valid UUID, otherwise null.
 * Use this at route boundaries before any DB query.
 */
export function parseUUID(value: unknown): string | null {
  const s = String(value ?? '').trim()
  return UUID_RE.test(s) ? s : null
}

const URL_RE = /^https?:\/\/.{1,2048}$/

/** Returns true if the value is a safe http/https URL under 2048 chars. */
export function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  return URL_RE.test(trimmed)
}

/** Max allowed scheduling offset: 30 days from now. */
const MAX_SCHEDULE_MS = 30 * 24 * 60 * 60 * 1000

/**
 * Validates a scheduledFor string. Returns the Date if valid, null otherwise.
 * Rules: must be a valid ISO date, in the future, and within 30 days.
 */
export function parseScheduledFor(value: unknown): Date | null {
  if (!value) return null
  const d = new Date(String(value))
  if (Number.isNaN(d.getTime())) return null
  const now = Date.now()
  if (d.getTime() <= now) return null
  if (d.getTime() > now + MAX_SCHEDULE_MS) return null
  return d
}
