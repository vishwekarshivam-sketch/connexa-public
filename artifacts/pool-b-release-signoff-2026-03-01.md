# Pool B Release Signoff — 2026-03-01

Status: COMPLETE

Smoke checks, security regression, staging runtime verify, and production read-only verify
all passed. Pool B V2 is live in production.

---

## Rollback Runbook

### App rollback

```bash
vercel rollback <prev-deployment-id> --yes
# Verify: run 03-staging-api-smoke.sh
```

### DB rollback (per migration)

```sql
-- 20260301150000 hybrid_account_deletion:
--   DROP FUNCTION IF EXISTS request_account_deletion(uuid);
--   DROP FUNCTION IF EXISTS execute_account_deletion(uuid);
--   Also remove the corresponding DELETE /api/account route.

-- 20260301140000 is_discoverable:
--   ALTER TABLE profiles DROP COLUMN IF EXISTS is_discoverable;
--   Remove the is_discoverable filter from the discover query in (app)/discover/page.tsx.

-- (no cron job migrations in this release)
```

### Verification checklist

- [ ] Boss GET `/api/pool-b/pools/:id/boss` returns 200
- [ ] Boss POST progress returns 200 or 400 "No active boss to update."
- [ ] Weekly stats GET `/api/pool-b/pools/:id/weekly-stats` returns 200
- [ ] Cron job health check passes (if STAGING_SUPABASE_URL + STAGING_SUPABASE_SERVICE_KEY available):
      run `03-staging-api-smoke.sh` — check `[7/7]` line

### Owner handoff

- Notify: [team lead]
- Revert PR: `git revert <merge-sha> && gh pr create`
- Incident note: [template]
