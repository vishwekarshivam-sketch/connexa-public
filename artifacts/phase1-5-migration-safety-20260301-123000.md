# Phase 1.5 — Migration Safety Automation
**Date:** 2026-03-01

## Deliverables

| File | Purpose |
|---|---|
| `scripts/migration-safety/01-drift-check.sh` | Drift check: local vs remote applied migrations |
| `scripts/migration-safety/02-schema-compat-check.sh` | Schema compat: verifies critical objects exist in DB |
| `scripts/migration-safety/schema-compat-checks.sql` | 50+ SQL assertions (columns, constraints, indexes, triggers, RLS, functions) |
| `.github/workflows/migration-guard.yml` | CI guard: drift + compat check on push/PR to main |
| `artifacts/migration-rollback-notes.md` | Rollback SQL for all 22 migration batches |
| `package.json` (updated) | Added `migration:drift`, `migration:drift:prod`, `migration:compat`, `migration:compat:prod` scripts |

---

## What Each Script Does

### `01-drift-check.sh [staging|production]`
1. Reads all `supabase/migrations/*.sql` filenames to get local version timestamps
2. Runs `supabase migration list --project-ref $PROJECT_REF`
3. Parses output to find lines with a local version but no applied date remotely
4. Exits 1 + prints the pending migration list if any are found
5. Saves a timestamped log to `artifacts/migration-drift-<target>-<ts>.log`

**Required env:** `SUPABASE_ACCESS_TOKEN`, `STAGING_PROJECT_REF` or `PROD_PROJECT_REF`

### `02-schema-compat-check.sh [staging|production]`
1. Runs `schema-compat-checks.sql` against the target DB via `psql`
2. Parses the `check_name|passed` output rows
3. Exits 1 if any row has `passed = false`
4. Saves a timestamped log to `artifacts/schema-compat-<target>-<ts>.log`

**Required env:** `SUPABASE_ACCESS_TOKEN`, `STAGING_PROJECT_REF`/`PROD_PROJECT_REF`, `STAGING_DB_PASSWORD`/`PROD_DB_PASSWORD`

### `schema-compat-checks.sql`
Covers 50+ assertions across:
- Table existence (14 tables)
- Column existence (14 critical columns)
- Constraint existence (3 CHECK constraints)
- Index existence (3 critical indexes)
- Trigger existence (2 triggers)
- RLS enabled (9 tables)
- Function existence (5 security-definer functions)

---

## CI Workflow: `.github/workflows/migration-guard.yml`

**Triggers:**
- `push` to `main` when `supabase/migrations/**` changes
- `pull_request` to `main` when `supabase/migrations/**` changes

**Jobs:**
1. `drift-check` — runs on both push and PR; fails PR if any local migration is unapplied on staging
2. `schema-compat` — runs on push only (after drift check passes); confirms staging DB schema matches app expectations

**Concurrency:** Cancel-in-progress on same ref to avoid stale checks.

**Artifacts:** Logs uploaded with 14-day retention for audit trail.

**Required GitHub Secrets:**
- `SUPABASE_ACCESS_TOKEN`
- `STAGING_PROJECT_REF`
- `STAGING_DB_PASSWORD`

---

## Local Usage

```bash
# Check if any local migrations are not applied to staging:
npm run migration:drift

# Check if staging DB schema is compatible with the current app:
npm run migration:compat

# Same checks against production:
npm run migration:drift:prod
npm run migration:compat:prod
```

---

## Rollback Notes Coverage

`artifacts/migration-rollback-notes.md` covers all 22 migration batches in reverse order with:
- What the batch does
- Risk level (Low / Medium / High / Critical)
- Data-loss warnings (⚠️ DATA LOSS)
- Exact rollback SQL
- Pre-execution checklist
