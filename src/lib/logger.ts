/**
 * Structured logger for Connexa API routes.
 *
 * Design:
 *  - Every log entry is a single-line JSON object → machine-parseable by
 *    Vercel log drains, Datadog, and similar tools.
 *  - A correlation ID (cid) is generated once per request and threaded
 *    through every log call so a full request trace can be assembled.
 *  - Sensitive values are redacted before emission: JWT bearer tokens in
 *    string values, and the full values of keys matching common secret
 *    naming patterns (token, secret, password, key, …).
 *  - Security events use normalized names from SEC.* constants so
 *    log-based alert rules can key on a single stable field.
 *
 * Rate-limited events (SEC.RATE_LIMITED):
 *  Messages rate-limiting is enforced at the DB/RLS layer (messages_rate_ok),
 *  not through an API route, so SEC.RATE_LIMITED is reserved for future API
 *  route-level throttling (e.g. /api/auth/user-exists).
 *
 * Policy-denied events (SEC.POLICY_DENIED):
 *  Fires when Postgres returns error code 42501 (RLS denied an unexpected
 *  write that slipped past app-level guards). Emit it inline in route
 *  handlers alongside the safeDbError call when you detect code === '42501'.
 */

// ─── Security event names ─────────────────────────────────────────────────────

export const SEC = {
  // Auth / access control
  AUTH_FAILED:   'auth_failed',    // 401: no valid session
  FORBIDDEN:     'forbidden',      // 403: authenticated but not authorised
  RATE_LIMITED:  'rate_limited',   // 429: request-level rate limit hit
  POLICY_DENIED: 'policy_denied',  // DB RLS denied an operation (pg code 42501)

  // Pool lifecycle
  POOL_JOINED:        'pool_joined',
  POOL_LEFT:          'pool_left',
  CHARTER_COMPLETED:  'charter_completed',
  ROLE_ASSIGNED:      'role_assigned',

  // Session lifecycle
  SESSION_STARTED:           'session_started',
  SESSION_CLOSED:            'session_closed',
  SESSION_EXTEND_REQUESTED:  'session_extend_requested',
  SESSION_EXTEND_CONFIRMED:  'session_extend_confirmed',

  // Boss challenge lifecycle
  BOSS_SUMMONED:  'boss_summoned',
  BOSS_DEFEATED:  'boss_defeated',
  BOSS_ARCHIVED:  'boss_archived',

  // Account lifecycle
  ACCOUNT_DELETED: 'account_deleted',
} as const

export type SecEvent = (typeof SEC)[keyof typeof SEC]

// ─── Redaction ────────────────────────────────────────────────────────────────

/** Keys whose values are fully redacted regardless of content. */
const SENSITIVE_KEY_RE = /token|secret|password|key|jwt|bearer|credential|auth/i

/** JWT bearer token pattern in string values (eyJxxx.yyy.zzz). */
const JWT_VALUE_RE = /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/g

function redactValue(value: unknown, depth: number): unknown {
  if (depth > 5) return '[deep]'
  if (value === null || value === undefined) return value
  if (typeof value === 'string') return value.replace(JWT_VALUE_RE, '[REDACTED_JWT]')
  if (typeof value === 'number' || typeof value === 'boolean') return value
  if (Array.isArray(value)) return value.map((item) => redactValue(item, depth + 1))
  if (typeof value === 'object') {
    const result: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      result[k] = SENSITIVE_KEY_RE.test(k) ? '[REDACTED]' : redactValue(v, depth + 1)
    }
    return result
  }
  return value
}

/** Apply the redaction rules to a log payload object. */
export function redact(payload: Record<string, unknown>): Record<string, unknown> {
  return redactValue(payload, 0) as Record<string, unknown>
}

// ─── Error serialisation ──────────────────────────────────────────────────────

/**
 * Converts an unknown thrown value or Supabase error object into a safe,
 * loggable shape. Never includes stack traces or raw SQL.
 */
function serializeError(err: unknown): Record<string, unknown> {
  if (err instanceof Error) {
    return {
      name: err.name,
      message: err.message,
      // Include `code` if present (e.g. Node/Supabase postgres error codes)
      ...('code' in err && err.code ? { code: (err as NodeJS.ErrnoException).code } : {}),
    }
  }
  if (err && typeof err === 'object') {
    // Supabase error shape: { message, code, details, hint }
    const e = err as Record<string, unknown>
    return {
      message: typeof e.message === 'string' ? e.message : undefined,
      code: typeof e.code === 'string' ? e.code : undefined,
    }
  }
  return { raw: String(err) }
}

// ─── Emit ─────────────────────────────────────────────────────────────────────

type LogLevel = 'info' | 'warn' | 'error'

function emit(level: LogLevel, event: string, payload: Record<string, unknown>) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    ...redact(payload),
  }
  const line = JSON.stringify(entry)
  if (level === 'error') {
    console.error(line)
  } else {
    console.log(line)
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export const log = {
  /** General informational event (state changes, lifecycle steps). */
  info(event: string, payload: Record<string, unknown> = {}) {
    emit('info', event, payload)
  },

  /** Warning-level event that does not require immediate action. */
  warn(event: string, payload: Record<string, unknown> = {}) {
    emit('warn', event, payload)
  },

  /**
   * Error-level event.
   * `err` is serialised and redacted; `payload` is merged in alongside it.
   */
  error(event: string, err: unknown, payload: Record<string, unknown> = {}) {
    emit('error', event, { err: serializeError(err), ...payload })
  },

  /**
   * Security event — always emitted at warn level with a normalised event name
   * from SEC.* so alerting rules can key on a single stable field.
   */
  security(event: SecEvent, payload: Record<string, unknown> = {}) {
    emit('warn', event, payload)
  },
}

// ─── Correlation ID ───────────────────────────────────────────────────────────

/**
 * Generate a fresh correlation ID for one request boundary.
 *
 * In pool-b routes the ID is created inside requirePoolBContext() and
 * threaded through PoolApiContext.correlationId so every log call in that
 * request shares the same cid.
 *
 * For routes that don't go through requirePoolBContext (e.g. user-exists),
 * call newCorrelationId() at the top of the handler.
 */
export function newCorrelationId(): string {
  return crypto.randomUUID()
}
