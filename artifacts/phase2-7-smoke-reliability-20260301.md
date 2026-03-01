# Phase 2 — Task 7: Release Smoke/Preflight Reliability
**Date:** 2026-03-01

## Summary

Rewrote `scripts/poolb-release/03-staging-api-smoke.sh` from a basic curl-and-print loop to a structured, deterministic pass/fail smoke harness.

---

## Changes

| File | Change |
|---|---|
| `scripts/poolb-release/03-staging-api-smoke.sh` | Rewritten — 9 checks (was 6), pass/fail tracking, inline hints, security boundary section |

---

## What changed in the script

### Before
- 6 checks printed raw curl output, no explicit pass/fail per check
- No summary count; only exit code indicated overall result
- No security boundary checks (unauthenticated requests)
- Failures were silent unless the caller read curl output

### After

#### Structure
```
Section A (1–6): Happy-path — authenticated member → 200/expected codes
Section B (7–9): Security boundary — no auth → must 401
Summary:         passed: N/M  |  failed: N/M  |  Smoke: PASSED/FAILED
```

#### Helpers added
- `pass()` — prints `[ok] label — detail`, increments `pass_count`
- `fail()` — prints `[fail] label — detail`, increments `fail_count`, calls `check_inline_hints()`
- `check_inline_hints()` — detects known failure signatures and emits targeted guidance:
  - `401 Unauthorized` in body → "STAGING_USER_JWT may be expired"
  - `"Pool B V2 is disabled"` in body → "check NEXT_PUBLIC_POOL_B_V2_ENABLED, POOL_B_V2_ROLLOUT_PERCENT, POOL_B_V2_ALLOWLIST on Vercel staging, then redeploy"

#### Expanded checks

| Check | What it tests | Pass condition |
|---|---|---|
| [1/9] weekly stats GET | `/pools/:id/weekly-stats` auth flow | 200 |
| [2/9] pool bundle GET | `/pools/:id` full bundle | 200 |
| [3/9] boss GET | `/pools/:id/boss` fetch | 200 |
| [4/9] boss progress POST | `{"action":"progress","delta":5}` | 200 (boss active) or 400 "no active boss" |
| [5/9] boss archive POST | `{"action":"archive"}` anchor guard | 200 (anchor), 403 (non-anchor), or 404 (no boss) |
| [6/9] boss GET post-action | re-fetch after mutations | 200 |
| [7/9] no-auth pool bundle | GET `/pools/:id` without JWT | **must 401** |
| [8/9] no-auth boss GET | GET `/pools/:id/boss` without JWT | **must 401** |
| [9/9] no-auth sessions POST | POST `/sessions` without JWT | **must 401** |

---

## Usage

```bash
export STAGING_BASE_URL=https://connexa-staging.vercel.app
export STAGING_USER_JWT=<valid-jwt>
export STAGING_POOL_ID=<pool-uuid>
npm run release:poolb:staging:smoke
```

Expected terminal output on a healthy staging environment:
```
=== Section A: Happy-path (authenticated member) ===
[1/9] weekly stats GET (http 200)
  [ok] [1/9] weekly stats GET — 200
...
=== Section B: Security boundary (no auth → must 401) ===
[7/9] pool bundle GET (no auth) (http 401)
  [ok] [7/9] no-auth pool bundle — 401 — auth guard in place
...
=== Smoke Summary ===
  passed: 9/9
  failed: 0/9
  log:    artifacts/pool-b-staging-api-smoke-20260301-HHMMSS.log

Smoke: PASSED
```

---

## npm Script

Already registered in `package.json`:
```json
"release:poolb:staging:smoke": "./scripts/poolb-release/03-staging-api-smoke.sh"
```
