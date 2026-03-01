# Phase 1.2 — Input Validation Hardening Results

Date: 2026-03-01
Status: COMPLETE ✅

## New Shared Helper

`src/lib/api-validation.ts` — pure TS, no framework deps:
- `isValidUUID(v)` — UUID regex check
- `parseUUID(v)` — returns UUID string or null
- `isValidHttpUrl(v)` — http/https URL, max 2048 chars
- `parseScheduledFor(v)` — valid ISO date, future, max 30 days

## Fixes Applied

| Route | Gap | Fix |
|---|---|---|
| `study/session` GET | `matchId` query param not UUID-validated | `parseUUID()` — returns 400 on malformed |
| `study/session` POST | `matchId`/`sessionId` body not UUID-validated | `parseUUID()` on both |
| `study/session` POST | `action` not allowlisted — unknown action could slip | Upfront `VALID_SESSION_ACTIONS` check |
| `study/session` POST close | `reason` field uncapped (unbounded string) | `.slice(0, 80)` cap added |
| `study/checkpoint` POST | `sessionId` not UUID-validated | `parseUUID()` |
| `study/presence` POST | `matchId` not UUID-validated | `parseUUID()` |
| `study/lobby/leave` POST | `lobbyId` not UUID-validated | `parseUUID()` |
| `study/rematch` POST | `matchId`/`sessionId` not UUID-validated | `parseUUID()` on both |
| `study/rematch` POST | `scheduledFor` had no upper bound (year 9999 possible) | `parseScheduledFor()` — max 30 days |
| `pool-b/pools/[id]/role` POST | `targetUserId` body field not UUID-validated | UUID regex in `parseRoleAssignInput` |
| `pool-b/sessions` POST | `poolId` body not UUID-validated | UUID regex in `parseSessionCreateInput` |
| `pool-b/sessions/[id]/action` POST | `action` not upfront-allowlisted | `VALID_POOL_SESSION_ACTIONS` constant check |

## Not Fixable at API Route Level (Noted)
- `resource` signal URLs in chat messages — chat writes go directly via Supabase client, no API route.
  **Recommendation**: Add a Postgres `CHECK` constraint or trigger on `messages.signal_meta` that validates URL format when `signal_type = 'resource'`. (Phase 3 DB task)

## TypeScript Check
No type errors in any modified file.

## Files Modified
- `src/lib/api-validation.ts` (NEW)
- `src/lib/pool-b-server.ts`
- `src/app/api/study/session/route.ts`
- `src/app/api/study/checkpoint/route.ts`
- `src/app/api/study/presence/route.ts`
- `src/app/api/study/lobby/leave/route.ts`
- `src/app/api/study/rematch/route.ts`
- `src/app/api/pool-b/sessions/route.ts`
- `src/app/api/pool-b/sessions/[id]/action/route.ts`
- `src/app/api/pool-b/pools/[id]/role/route.ts`
