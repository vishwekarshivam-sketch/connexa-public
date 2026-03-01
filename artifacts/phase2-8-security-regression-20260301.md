# Phase 2 — Task 8: Security Regression Test Matrix
**Date:** 2026-03-01

## Summary

Created `scripts/security-regression/01-security-regression.sh` — a structured, deterministic security regression harness covering all 11 Pool B API endpoints across three security layers.

---

## Deliverables

| File | Change |
|---|---|
| `scripts/security-regression/01-security-regression.sh` | New — 17-check security regression script |
| `artifacts/phase2-8-security-regression-20260301.md` | This artifact |
| `package.json` | Added `test:security-regression` script |

---

## Check Coverage

### Section A — No-auth → 401 (auth guard completeness)

Tests every Pool B API endpoint without an auth header. Extends the 3-endpoint check in the smoke script to cover all 11 routes.

| Check | Endpoint | Method | Expected |
|---|---|---|---|
| 1 | `/api/pool-b/pools` | GET | 401 |
| 2 | `/api/pool-b/pools` | POST | 401 |
| 3 | `/api/pool-b/pools/:id` | GET | 401 |
| 4 | `/api/pool-b/pools/:id/weekly-stats` | GET | 401 |
| 5 | `/api/pool-b/pools/:id/boss` | GET | 401 |
| 6 | `/api/pool-b/pools/:id/boss` | POST | 401 |
| 7 | `/api/pool-b/pools/:id/join` | POST | 401 |
| 8 | `/api/pool-b/pools/:id/leave` | POST | 401 |
| 9 | `/api/pool-b/pools/:id/charter` | POST | 401 |
| 10 | `/api/pool-b/pools/:id/role` | POST | 401 |
| 11 | `/api/pool-b/sessions` | GET | 401 |

### Section B — Non-member → 403 (pool membership guard)

Requires `STAGING_NONMEMBER_JWT`. Skipped with `[skip]` if not set.

| Check | Endpoint | Method | Expected |
|---|---|---|---|
| 12 | `/api/pool-b/pools/:id` | GET | 403 |
| 13 | `/api/pool-b/pools/:id/weekly-stats` | GET | 403 |
| 14 | `/api/pool-b/pools/:id/boss` | GET | 403 |
| 15 | `/api/pool-b/pools/:id/boss` | POST (progress) | 403 |

### Section C — Anchor-only role gate (informational)

Uses `STAGING_USER_JWT`. If JWT belongs to a non-anchor → 403 confirms the guard.
If JWT is an anchor → skip with cleanup (no test boss left active after run).

| Check | Action | Expected |
|---|---|---|
| 16 | Boss summon (non-anchor) | 403 |
| 17 | Boss archive (non-anchor) | 403 |

---

## Required Environment Variables

```bash
STAGING_BASE_URL=https://connexa-staging.vercel.app
STAGING_USER_JWT=<valid-jwt>           # ideally non-anchor pool member
STAGING_POOL_ID=<pool-uuid>
```

## Optional Environment Variables

```bash
STAGING_NONMEMBER_JWT=<valid-jwt>      # enables Section B (non-member 403 checks)
```

---

## Running

```bash
npm run test:security-regression
```

Expected output on a healthy deployment:
```
=== Section A: No-auth → must 401 (all Pool B endpoints) ===
[1/17] GET /pools (list, no auth) (http 401)
  [ok]   [1/17] GET /pools no-auth — 401 — auth guard in place
...
=== Section B: Non-member → must 403 ===
  [skip] [12–15] Section B skipped — set STAGING_NONMEMBER_JWT to a JWT for a user not in STAGING_POOL_ID
...
=== Section C: Anchor-only gate (non-anchor boss ops) ===
[16/17] POST /pools/:id/boss summon (role gate) (http 403)
  [ok]   [16/17] boss summon role gate — 403 — non-anchor correctly blocked
...
=== Security Regression Summary ===
  passed:  13/17
  failed:  0/17
  skipped: 4/17
  log:     artifacts/pool-b-security-regression-20260301-HHMMSS.log

Security Regression: PASSED (skips noted above)
```

---

## Relationship to Smoke Script

| Script | Focus | Checks |
|---|---|---|
| `03-staging-api-smoke.sh` | Happy-path + basic auth boundary | 9 (6 happy + 3 no-auth) |
| `01-security-regression.sh` | Auth completeness + membership + role | 17 (11 no-auth + 4 non-member + 2 role) |

The two scripts are complementary. Smoke runs on every release; security regression runs on demand or in CI on security-relevant changes.
