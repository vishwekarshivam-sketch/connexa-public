# Task 16 — Governance / Compliance Decisions
**Date:** 2026-03-01
**Status: APPROVED** — All decisions recorded 2026-03-01.

---

## Context: Existing Data Lifecycle (from codebase)

| Data type | Current retention behaviour |
|---|---|
| Unverified auth users | Auto-deleted after 24h (pg_cron hourly job — `20260222101500`) |
| Weekend match drops | Weekly job drops unmatched users from pools (pg_cron — `20260220190500`) |
| Messages | Retained indefinitely; sender anonymised on account deletion (see Decision 1) |
| Pool sessions | Retained indefinitely; participant anonymised on account deletion |
| Boss challenges | Retained indefinitely |
| Profile data | Cascade-deleted when auth user is hard-deleted |
| Birthdates | Stored in `profile_birthdates` — cascade-deleted with profile |

---

## Decision 1 — Account Deletion Semantics

**Chosen: Option C — Hybrid**

- `auth.users` row hard-deleted → `profiles` cascade-deleted automatically.
- `messages.sender_id` set to NULL (messages retained; author anonymised). — migration `20260301150000`.
- `pool_session_participants.user_id` set to NULL (session records retained; participant anonymised). — same migration.
- Pool memberships, likes, blocks, matches: cascade-deleted (via existing FKs).

**Implementation:** Complete.
- Migration: `supabase/migrations/20260301150000_hybrid_account_deletion.sql`
- API route: `src/app/api/account/route.ts` — `DELETE /api/account`
- Settings page toggle UI: **pending** (tracked separately).

```
Account deletion method:  [x] C — Hybrid

Approved by: Shivam Vishwekar  Date: 2026-03-01
```

---

## Decision 2 — Data Retention Periods

**Chosen: Forever (user data) / 1 month (backend logs)**

- **User-visible data** (messages, pool sessions, boss challenges): retained forever unless the user explicitly deletes their account or a specific message/record.
- **Backend structured logs** (Vercel / Axiom): 1-month retention.
- No scheduled auto-purge of user data (messages are not automatically deleted).

**Implementation:** No migration needed (existing behaviour). Configure log drain retention to 30 days in Axiom/Datadog settings.

```
Messages retention after deletion:      forever (until explicit user delete)
Pool session retention after deletion:  forever (participant anonymised)
Boss challenge retention:               forever
Structured log retention:               30 days (configure in log drain provider)

Approved by: Shivam Vishwekar  Date: 2026-03-01
```

---

## Decision 3 — OTP Expiry

**Chosen: 600 seconds (10 minutes)**

`supabase/config.toml` updated: `otp_expiry = 600`.
Apply with: `supabase db push --linked` (or push via Vercel Supabase integration).

```
OTP expiry setting:  [x] Change to 600s (10 min)

Approved by: Shivam Vishwekar  Date: 2026-03-01
```

---

## Decision 4 — Privacy / Discovery Visibility

**Chosen: Option B — Add `is_discoverable` toggle**

- Column `is_discoverable boolean default true` added to profiles.
- Discover query updated: `.eq('is_discoverable', true)` added alongside existing `.eq('is_visible', true)`.
- Settings page toggle UI: **pending** (tracked separately — needs a toggle in the settings screen to let users flip `is_discoverable`).

**Implementation:** Complete (DB + query filter).
- Migration: `supabase/migrations/20260301140000_is_discoverable_flag.sql`
- Discover filter: `src/app/(app)/discover/page.tsx` line ~870

```
Discovery visibility policy:  [x] B — Add is_discoverable toggle

Approved by: Shivam Vishwekar  Date: 2026-03-01
```

---

## Decision 5 — Minor / Age Policy

**Chosen: IITB email sufficient**

The `25b[0-9]{4}@iitb.ac.in` email regex enforced in `src/app/api/auth/user-exists/route.ts` and Supabase auth is sufficient as identity and implicit age verification for the current IITB-only context.

```
Age/identity gate:  [x] IITB email sufficient (current)

Approved by: Shivam Vishwekar  Date: 2026-03-01
```

---

## Pending Implementation Tickets

| Ticket | Description | Priority |
|---|---|---|
| Settings — is_discoverable toggle | Add toggle in Settings page for users to opt out of discovery | P2 |
| Settings — account deletion flow | Add "Delete Account" section with confirmation step in Settings page; calls `DELETE /api/account` | P1 |
| Axiom log drain retention | Set retention to 30 days in Axiom dataset settings | P2 |
| OTP expiry push | Apply `supabase/config.toml` change to staging + production via `supabase db push --linked` | P1 |
| Hybrid deletion migrations push | Apply `20260301140000` and `20260301150000` to staging + production | P1 |

---

## Sign-off Checklist

```
[x] Decision 1 (Account Deletion) — approved; API route + migration complete; UI ticket open
[x] Decision 2 (Retention Periods) — approved; no migration needed; log drain config pending
[x] Decision 3 (OTP Expiry) — approved; config.toml updated; push pending
[x] Decision 4 (Discovery Visibility) — approved; migration + filter complete; UI ticket open
[x] Decision 5 (Age Policy) — approved; no change needed
[x] Task 16 complete
```
