# Phase 1.6 — Logging + Alerting Instrumentation
**Date:** 2026-03-01

## Deliverables

| File | Change |
|---|---|
| `src/lib/logger.ts` | New — structured logger with SEC constants, redact guard, correlation ID |
| `src/lib/pool-b-server.ts` | `PoolApiContext` + `correlationId`; `auth_failed` in `requirePoolBContext`; `forbidden` in `ensurePoolMembership` |
| `src/app/api/pool-b/pools/[id]/boss/route.ts` | `boss_summoned`, `boss_defeated`, `boss_archived`, `forbidden` events; replace `console.error` |
| `src/app/api/pool-b/sessions/[id]/action/route.ts` | `session_started`, `session_extend_requested`, `session_extend_confirmed`, `session_closed`, `forbidden` events |
| `src/app/api/auth/user-exists/route.ts` | Correlation ID generation; all `console.error` replaced with `log.error` (redaction guard applied) |

---

## Checklist Item Coverage

### 1. Correlation ID on API error logs ✅
- `newCorrelationId()` is called once per request at the boundary.
- Pool-B routes: generated in `requirePoolBContext()` and threaded through `PoolApiContext.correlationId` to every log call in that request.
- Non-pool-B routes (user-exists): generated at the top of the POST handler.
- Every `log.error()` and `log.security()` call includes `{ cid }`.

### 2. Normalised security event names ✅

| Event | Trigger |
|---|---|
| `auth_failed` | `requirePoolBContext`: no valid session (401), or Pool B V2 feature disabled (404) |
| `forbidden` | `ensurePoolMembership`: non-member (403); boss summon/archive by non-anchor (403); session close by non-participant (403); declaration by non-participant (403) |
| `rate_limited` | Defined in SEC constants. Reserved for future route-level throttle (e.g. `/api/auth/user-exists`). DB-level message rate limit fires via `messages_rate_ok()` RLS — no app-route hook today. |
| `policy_denied` | Defined in SEC constants. Emit inline in any route when `safeDbError` receives Postgres code `42501`. |
| `boss_summoned` | After successful boss INSERT |
| `boss_defeated` | When `nextProgress >= targetPoints` in boss progress action |
| `boss_archived` | After successful boss archive UPDATE |
| `session_started` | After `accept_start` fully succeeds (participants + presence upserted) |
| `session_extend_requested` | After `request_extend` DB update succeeds |
| `session_extend_confirmed` | After `confirm_extend` DB update succeeds |
| `session_closed` | After `close` DB update + session_completed counter update |

### 3. Redaction guard for tokens/secrets ✅
- `redact()` in `logger.ts` recursively walks every log payload.
- **Keys** matching `/token|secret|password|key|jwt|bearer|credential|auth/i` → value replaced with `[REDACTED]`.
- **String values** containing JWT bearer patterns (`eyJxxx.yyy.zzz`) → replaced with `[REDACTED_JWT]`.
- Depth limit of 5 prevents infinite recursion on circular-ish objects.
- Applied to all log payloads before emission, including error objects serialised by `serializeError()`.

### 4. Structured logs for boss/session critical actions ✅
All critical state-change events emit single-line JSON to stdout/stderr (captured by Vercel log drains):

```json
{"ts":"2026-03-01T13:00:00.000Z","level":"warn","event":"session_started","cid":"uuid","sessionId":"uuid","poolId":"uuid","acceptedBy":"uuid","proposedBy":"uuid","plannedMinutes":50}
{"ts":"2026-03-01T13:00:00.000Z","level":"warn","event":"boss_summoned","cid":"uuid","poolId":"uuid","bossId":"uuid","userId":"uuid","targetPoints":100,"durationHours":72}
{"ts":"2026-03-01T13:00:00.000Z","level":"warn","event":"forbidden","cid":"uuid","poolId":"uuid","userId":"uuid","action":"boss_summon","reason":"not_anchor"}
```

---

## Logger Design

```
src/lib/logger.ts
├── SEC        — Normalised event name constants (18 events)
├── redact()   — Payload sanitiser (sensitive keys + JWT strings)
├── log.info()   — Informational events (level: info)
├── log.warn()   — Warning events (level: warn)
├── log.error()  — Error events with error serialisation (level: error)
├── log.security() — Security events from SEC.* (level: warn)
└── newCorrelationId() — crypto.randomUUID() per request boundary
```

Output format: single-line JSON per entry — compatible with Vercel log drains, Datadog, Axiom, LogDNA.

---

## TypeScript
- Zero new TypeScript errors introduced. Only pre-existing unrelated errors remain (`corridor/frequency` page type and `onboarding/photos` context name).
