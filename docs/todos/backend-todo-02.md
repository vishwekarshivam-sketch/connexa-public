# Backend TODO 02 (Pool-B + Jobs)

## Brief Update (2026-03-02)
- Weekend drop/pool scripts and boss API safeguards were recently hardened.
- Release scripts exist under `scripts/poolb-release`, but monitoring can be tighter.

## TODO
- [x] Add post-deploy health checks for scheduled weekend jobs.
  - Directory: `scripts/poolb-release/` and `supabase/migrations/`
  - Files to change: `scripts/poolb-release/03-staging-api-smoke.sh`, new migration `20260302000001_check_weekend_drop_jobs_rpc.sql`
  - Done when: smoke script verifies scheduled job existence + last-run status and exits non-zero on failure.

- [x] Add non-2xx logging/alert path for Pool-B boss API.
  - Directory: `src/app/api/pool-b/pools/[id]/boss/`
  - Files to change: `src/app/api/pool-b/pools/[id]/boss/route.ts`
  - Done when: non-2xx outcomes include structured server logs (request id, pool id, status, reason) and consistent response payload.

- [x] Document rollback runbook for Pool-B releases.
  - Directory: `artifacts/` and `scripts/poolb-release/`
  - Files to change: `artifacts/pool-b-release-signoff-2026-03-01.md` (append runbook section), `scripts/poolb-release/01-preflight.sh` (add pointer comments if needed)
  - Done when: runbook lists exact rollback commands, verification checks, and owner handoff checklist.
