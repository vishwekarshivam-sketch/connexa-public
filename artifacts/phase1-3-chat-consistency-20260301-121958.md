# Phase 1.3 — Chat/Data Consistency Guards

Date: 2026-03-01
Status: COMPLETE ✅

## Findings

| ID | Location | Issue |
|----|----------|-------|
| C1 | `retryMessage()` client | No idempotency key — network drop after DB insert success → user retries → duplicate row |
| C2 | `sendMessage()` client | No send throttle beyond `sending` boolean — rapid-fire possible once previous send resolves |
| C3 | Realtime subscription | Every realtime event calls `fetchMessages()` immediately — 5 simultaneous events = 5 fetches |
| C4 | `messages_allow_seen_update_only` trigger | `seen_at` could be reset to null — no forward-only guard |
| C5 | `messages.signal_meta` | No DB constraint validating URL when `signal_type = 'resource'` (noted in Phase 1.2) |

## Fixes Applied

### DB Migration: `20260301120000_chat_consistency_guards.sql`
1. **Idempotency key column**: `messages.idempotency_key uuid` + partial unique index — prevents duplicate inserts on retry
2. **Trigger tightened**: `seen_at` can now only transition `null → timestamp`, never unset. Also blocks `idempotency_key` mutation.
3. **Resource URL constraint**: `messages_resource_url_check` — when `signal_type = 'resource'`, `signal_meta.url` must match `^https?://.{1,2000}$`
4. **Anti-spam RLS**: `messages_rate_ok()` function + updated INSERT policy limits to < 5 messages per 5 seconds per user at the DB level

### Client: `src/app/(app)/chat/[matchId]/page.tsx`
5. **Anti-spam throttle**: `lastSentRef` — minimum 500ms between sends enforced client-side
6. **Idempotency key on send**: `crypto.randomUUID()` generated per message, stored in `idempotencyKeysRef`, passed as `idempotency_key` in insert
7. **Retry reuses key**: `retryMessage()` reuses the stored key → if original insert landed (23505 unique violation), treats it as success and fetches the existing row
8. **Debounced realtime fetches**: `debouncedFetchMessages` (120ms window) replaces direct `fetchMessages()` calls in realtime subscription — coalesces bursts of events

## Test Cases for Duplicate Realtime Events / Retry Races

| Scenario | Expected Behavior |
|---|---|
| Insert succeeds, response lost → retry | `idempotency_key` unique violation → client removes optimistic, fetches real row |
| 5 realtime events in 50ms | Only 1 `fetchMessages()` call fires after 120ms |
| User taps send twice in 200ms | Second send blocked by `lastSentRef` throttle |
| User sends 6 messages in 5 seconds | 6th insert rejected by DB RLS (`messages_rate_ok()` = false) |
| `seen_at` update tries to set null | Trigger raises exception, update rejected |
| `resource` signal with non-URL content | DB `messages_resource_url_check` constraint rejects insert |

## Files Modified
- `supabase/migrations/20260301120000_chat_consistency_guards.sql` (NEW)
- `src/app/(app)/chat/[matchId]/page.tsx`

## TypeScript Check
No new type errors.
