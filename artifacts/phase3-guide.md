# Phase 3 — Shared Execution Guide
**Date:** 2026-03-01

Phase 3 is "Shared Execution" — the scripts are fully automated, but you must supply real credentials and run them in the correct order.

---

## Overview

| Task | Script | What it does |
|---|---|---|
| 10 | `scripts/poolb-release/10-staging-db-validate.sh` | Drift check → apply migrations → schema compat → sign-off |
| 11 | `scripts/poolb-release/11-staging-runtime-verify.sh` | Preflight → smoke (9) → security regression (17) → sign-off |
| 12 | `scripts/poolb-release/12-production-runtime-verify.sh` | Read-only prod smoke (7) → sign-off |

Run in order: **10 → 11 → 12**. Do not proceed to the next task if the current sign-off artifact shows `Overall: FAILED`.

---

## Task 10 — Staging DB Security Validation

### Required env vars

```bash
export SUPABASE_ACCESS_TOKEN=<your-supabase-pat>
export STAGING_PROJECT_REF=<staging-project-ref>     # e.g. abcdefghijklmnop
export STAGING_DB_PASSWORD=<staging-db-password>
```

### Run

```bash
# Full (drift check + apply pending migrations + schema compat):
npm run release:poolb:staging:db:validate

# Check-only (drift + compat, no migration push):
./scripts/poolb-release/10-staging-db-validate.sh --check-only
```

### What it does
1. **Drift check** — lists any local migrations not yet applied to staging
2. **Apply migrations** — pushes pending migrations via `supabase db push --linked` (skipped in check-only mode)
3. **Schema compat** — 50+ SQL assertions: columns, constraints, RLS enabled, triggers, functions
4. **Sign-off artifact** — writes `artifacts/phase3-10-staging-db-signoff-*.md`

### Pass criteria
- Drift check: 0 pending migrations after step 2
- Schema compat: 0 failed checks
- Sign-off artifact: `Overall: PASSED`

---

## Task 11 — Staging Runtime Verification

### Required env vars

```bash
export STAGING_BASE_URL=https://connexa-staging.vercel.app
export STAGING_USER_JWT=<fresh-jwt-for-pool-b-member>
export STAGING_POOL_ID=<pool-uuid-the-user-belongs-to>
export STAGING_PROJECT_REF=<staging-project-ref>     # for JWT issuer check
```

### Recommended (enables full security regression Section B)

```bash
export STAGING_NONMEMBER_JWT=<jwt-for-user-NOT-in-the-pool>
```

### Get a fresh JWT

```bash
# In browser: open DevTools → Application → Local Storage → sb-<ref>-auth-token
# Or: supabase auth token --project-ref $STAGING_PROJECT_REF
```

### Run

```bash
npm run release:poolb:staging:verify
```

### What it does
1. **Preflight** — validates JWT (not expired, correct issuer)
2. **API smoke** — 9 checks: happy-path (1–6) + auth boundary (7–9)
3. **Security regression** — 17 checks: all-endpoint no-auth (11) + non-member 403 (4, if STAGING_NONMEMBER_JWT set) + role gate (2)
4. **Sign-off artifact** — writes `artifacts/phase3-11-staging-runtime-signoff-*.md`

### Pass criteria
- Preflight: passes
- Smoke: 9/9 passed
- Security regression: 0 failures (skips are acceptable; Section B skip noted in artifact)
- Sign-off artifact: `Overall: PASSED`

---

## Task 12 — Production Runtime Verification

Run this **after** merging and deploying to production.

### Required env vars

```bash
export PROD_BASE_URL=https://connexa.vercel.app    # must NOT contain "staging"
export PROD_USER_JWT=<fresh-jwt-for-production-member>
export PROD_POOL_ID=<production-pool-uuid>
```

### Run

```bash
npm run release:poolb:prod:verify
```

### What it does
- **Read-only GET checks only** — no POST/mutations on production
- Section A: authenticated GETs to pool bundle, weekly-stats, boss, sessions → 200
- Section B: unauthenticated GETs → 401 (confirms auth guard not broken by deploy)
- Section C (manual): check Vercel runtime logs for 4xx/5xx rate vs pre-deploy baseline
- **Sign-off artifact** — writes `artifacts/phase3-12-production-runtime-signoff-*.md`

### Pass criteria
- All 7 automated checks pass
- Section C: no sustained 4xx/5xx rate increase in Vercel runtime logs
- Sign-off artifact: `Overall: PASSED`

---

## Full Release Checklist

```
[ ] Task 10 sign-off: artifacts/phase3-10-staging-db-signoff-*.md — Overall: PASSED
[ ] Task 11 sign-off: artifacts/phase3-11-staging-runtime-signoff-*.md — Overall: PASSED
[ ] Task 12 sign-off: artifacts/phase3-12-production-runtime-signoff-*.md — Overall: PASSED
[ ] Task 12 Section C: Vercel runtime logs checked — no regression
[ ] Phase 3 complete — proceed to Phase 4 (secret rotation, monitoring)
```

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Smoke check 401 on happy-path | JWT expired | Refresh JWT from browser/supabase CLI |
| Smoke check "Pool B V2 is disabled" | Feature flag off | Set `NEXT_PUBLIC_POOL_B_V2_ENABLED=1` in Vercel, redeploy |
| Schema compat FAILED | Migration not applied | Re-run Task 10 without `--check-only` |
| Security regression Section B skipped | STAGING_NONMEMBER_JWT not set | Set it to a JWT of a user not in the pool |
| Production smoke 200 instead of 401 | Auth guard broken | Critical — investigate immediately, do not proceed |
