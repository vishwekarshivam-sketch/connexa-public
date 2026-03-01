# Pool B Release Signoff (Partial)
Date: 2026-02-28
Status: BLOCKED ON NETWORK + MISSING RUNTIME INPUTS

## What Was Completed in This Run
1. Added deterministic canary rollout support in feature flags:
   - File: `/Users/shivamvishwekar/Documents/connexa-codex/src/lib/feature-flags.ts`
   - New env: `POOL_B_V2_ROLLOUT_PERCENT` (0-100)
   - Behavior:
     - `POOL_B_V2_ALLOWLIST` users always enabled.
     - If no rollout percent is set, legacy behavior is preserved.
     - If percent is set, deterministic hash bucketing gates access.

2. Added release execution scripts:
   - `/Users/shivamvishwekar/Documents/connexa-codex/scripts/poolb-release/01-preflight.sh`
   - `/Users/shivamvishwekar/Documents/connexa-codex/scripts/poolb-release/02-staging-db-activate.sh`
   - `/Users/shivamvishwekar/Documents/connexa-codex/scripts/poolb-release/03-staging-api-smoke.sh`

3. Added npm shortcuts:
   - `release:poolb:preflight`
   - `release:poolb:staging:db`
   - `release:poolb:staging:smoke`
   - File: `/Users/shivamvishwekar/Documents/connexa-codex/package.json`

## Commands Executed + Results
1. `./scripts/poolb-release/01-preflight.sh`
   - Result: failed due missing env vars.
2. `./scripts/poolb-release/02-staging-db-activate.sh`
   - Result: blocked (missing `SUPABASE_ACCESS_TOKEN`, `STAGING_PROJECT_REF`, `STAGING_DB_PASSWORD`).
3. `npm run release:poolb:preflight`
   - Result: same expected preflight failure.
4. `SUPABASE_ACCESS_TOKEN=... STAGING_PROJECT_REF=okhiqabzjdzfjttdjhwy STAGING_DB_PASSWORD=... npm run release:poolb:staging:db`
   - Result: failed before migration apply due DNS/network failure in this environment:
   - `lookup api.supabase.com: no such host`
5. `SUPABASE_ACCESS_TOKEN=... STAGING_PROJECT_REF=okhiqabzjdzfjttdjhwy STAGING_DB_PASSWORD=... STAGING_BASE_URL=https://connexa-codex.vercel.app npm run release:poolb:preflight`
   - Result: env coverage improved; still missing:
   - `STAGING_USER_JWT`
   - `STAGING_POOL_ID`
6. One-time run with provided `STAGING_USER_JWT` + `STAGING_POOL_ID`:
   - `npm run release:poolb:preflight`
   - Result: **passed** (all required env vars present).
7. One-time run with same inputs:
   - `npm run release:poolb:staging:smoke`
   - Result: failed due DNS/network in this runtime:
   - `curl: (6) Could not resolve host: connexa-codex.vercel.app`

## Required Inputs Still Missing
- none for staging smoke (inputs provided successfully).

## Environment Limitation
- Current execution environment cannot resolve `api.supabase.com`, so `supabase link/db push` against hosted projects cannot be executed from this runtime.
- Current execution environment also cannot resolve `connexa-codex.vercel.app`, so API smoke against deployed app cannot be executed from this runtime.

## Remaining Work (Exact)
1. Staging DB activation:
   - Run `npm run release:poolb:staging:db`
   - Verify migrations applied and constraints/RLS valid.
2. Staging API smoke:
   - Run `npm run release:poolb:staging:smoke`
   - Validate weekly-stats + boss lifecycle endpoints.
3. Staging UX matrix:
   - Manual verification for Matches/Chat/Pool/Lens paths.
4. Canary rollout:
   - Configure:
     - `NEXT_PUBLIC_POOL_B_V2_ENABLED=true`
     - `POOL_B_V2_ROLLOUT_PERCENT=5` then `25` then `100`
     - Optional `POOL_B_V2_ALLOWLIST=<uuid,...>`
5. Production promotion:
   - Repeat DB activation + condensed smoke against production values.
6. Final closeout:
   - Update this signoff file from `BLOCKED` to `COMPLETE` with migration IDs and smoke logs.

## Current Completion Estimate
- Core implementation (Steps 1-7): complete.
- Release operations (this plan): 1/6 completed in this run (tooling + canary logic).
- Overall remaining: ~16-20% (env-dependent execution and rollout).
