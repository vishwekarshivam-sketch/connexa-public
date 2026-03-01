#!/usr/bin/env bash
# ─── Task 10: Staging DB Security Validation ──────────────────────────────────
# Orchestrates the full DB validation gate for staging:
#   Step 1 — Drift check (local vs remote)
#   Step 2 — Apply pending migrations (skipped if none pending, or with --check-only)
#   Step 3 — Schema compatibility check (columns, constraints, RLS, triggers)
#   Step 4 — Generate sign-off artifact
#
# Usage:
#   ./scripts/poolb-release/10-staging-db-validate.sh              # apply + verify
#   ./scripts/poolb-release/10-staging-db-validate.sh --check-only # drift + compat, no push
#
# Required env:
#   SUPABASE_ACCESS_TOKEN   — Supabase personal access token
#   STAGING_PROJECT_REF     — staging project ref
#   STAGING_DB_PASSWORD     — staging DB password (needed for compat check + push)
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

CHECK_ONLY=0
if [ "${1:-}" = "--check-only" ]; then
  CHECK_ONLY=1
fi

TIMESTAMP="$(date -u +%Y%m%d-%H%M%S)"
SIGNOFF_FILE="artifacts/phase3-10-staging-db-signoff-${TIMESTAMP}.md"
mkdir -p artifacts

# ─── Prerequisites ────────────────────────────────────────────────────────────

missing=0
for var in SUPABASE_ACCESS_TOKEN STAGING_PROJECT_REF STAGING_DB_PASSWORD; do
  if [ -z "${!var:-}" ]; then
    echo "[missing] env: $var"
    missing=1
  else
    echo "[ok]      env: $var"
  fi
done
for cmd in supabase psql; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "[missing] cmd: $cmd"
    missing=1
  else
    echo "[ok]      cmd: $cmd"
  fi
done
if [ "$missing" -ne 0 ]; then
  echo ""
  echo "DB validate: FAILED (missing prerequisites)"
  exit 1
fi

echo ""
echo "=== Task 10: Staging DB Security Validation ==="
echo "timestamp:  $TIMESTAMP"
echo "project:    $STAGING_PROJECT_REF"
echo "check-only: $CHECK_ONLY"
echo ""

# Accumulate results for the sign-off artifact
STEP_RESULTS=()

# ─── Step 1: Drift Check ──────────────────────────────────────────────────────

echo "--- Step 1: Migration Drift Check ---"
DRIFT_EXIT=0
./scripts/migration-safety/01-drift-check.sh staging 2>&1 || DRIFT_EXIT=$?

if [ "$DRIFT_EXIT" -eq 0 ]; then
  echo "[pass] Step 1 — drift check: no pending migrations"
  STEP_RESULTS+=("- [x] Step 1 Drift Check: PASSED — no pending migrations")
  MIGRATIONS_PENDING=0
else
  echo "[warn] Step 1 — drift check: pending migrations detected (exit ${DRIFT_EXIT})"
  STEP_RESULTS+=("- [ ] Step 1 Drift Check: PENDING — migrations not yet applied")
  MIGRATIONS_PENDING=1
fi
echo ""

# ─── Step 2: Apply Migrations ────────────────────────────────────────────────

if [ "$MIGRATIONS_PENDING" -eq 1 ]; then
  if [ "$CHECK_ONLY" -eq 1 ]; then
    echo "--- Step 2: Apply Migrations (SKIPPED — check-only mode) ---"
    echo "[skip] Step 2 — use --check-only=false or run: npm run release:poolb:staging:db"
    STEP_RESULTS+=("- [ ] Step 2 Apply Migrations: SKIPPED (check-only) — run: npm run release:poolb:staging:db")
    echo ""
  else
    echo "--- Step 2: Apply Migrations ---"
    PUSH_EXIT=0
    ./scripts/poolb-release/02-staging-db-activate.sh 2>&1 || PUSH_EXIT=$?
    if [ "$PUSH_EXIT" -eq 0 ]; then
      echo "[pass] Step 2 — migrations applied"
      STEP_RESULTS+=("- [x] Step 2 Apply Migrations: PASSED")
    else
      echo "[fail] Step 2 — migration push failed (exit ${PUSH_EXIT})"
      STEP_RESULTS+=("- [ ] Step 2 Apply Migrations: FAILED — see log above")
      echo ""
      echo "DB validate: FAILED at step 2"
      exit 1
    fi
    echo ""
  fi
else
  echo "--- Step 2: Apply Migrations (SKIPPED — none pending) ---"
  STEP_RESULTS+=("- [x] Step 2 Apply Migrations: N/A (no pending migrations)")
  echo ""
fi

# ─── Step 3: Schema Compatibility Check ───────────────────────────────────────

echo "--- Step 3: Schema Compatibility Check ---"
COMPAT_EXIT=0
./scripts/migration-safety/02-schema-compat-check.sh staging 2>&1 || COMPAT_EXIT=$?

if [ "$COMPAT_EXIT" -eq 0 ]; then
  echo "[pass] Step 3 — schema compat: all checks passed"
  STEP_RESULTS+=("- [x] Step 3 Schema Compat: PASSED — all column/constraint/RLS/trigger checks green")
else
  echo "[fail] Step 3 — schema compat: checks failed (exit ${COMPAT_EXIT})"
  STEP_RESULTS+=("- [ ] Step 3 Schema Compat: FAILED — see compat log in artifacts/")
fi
echo ""

# ─── Step 4: Generate Sign-off Artifact ───────────────────────────────────────

echo "--- Step 4: Generating Sign-off Artifact ---"

OVERALL="PASSED"
for r in "${STEP_RESULTS[@]}"; do
  if printf '%s' "$r" | grep -q '\- \[ \]'; then
    OVERALL="FAILED"
    break
  fi
done

cat > "$SIGNOFF_FILE" << ARTIFACT
# Phase 3 — Task 10: Staging DB Security Validation Sign-off
**Date:** $(date -u '+%Y-%m-%d %H:%M:%S UTC')
**Project:** ${STAGING_PROJECT_REF}
**Check-only:** ${CHECK_ONLY}

## Steps

$(printf '%s\n' "${STEP_RESULTS[@]}")

## Next Steps

$(if [ "$OVERALL" = "PASSED" ]; then
  echo "DB gate is clear. Proceed to Task 11: Staging Runtime Verification."
  echo ""
  echo "\`\`\`bash"
  echo "export STAGING_BASE_URL=..."
  echo "export STAGING_USER_JWT=..."
  echo "export STAGING_POOL_ID=..."
  echo "npm run release:poolb:staging:verify"
  echo "\`\`\`"
else
  echo "DB gate is NOT clear. Resolve all failed steps above before proceeding."
fi)

## Validation Log References
$(ls artifacts/migration-drift-staging-*.log 2>/dev/null | tail -1 | xargs -I{} echo "- Drift log: {}" || echo "- No drift log found")
$(ls artifacts/schema-compat-staging-*.log 2>/dev/null | tail -1 | xargs -I{} echo "- Compat log: {}" || echo "- No compat log found")

## Overall: ${OVERALL}
ARTIFACT

echo "[pass] Step 4 — sign-off artifact: $SIGNOFF_FILE"
echo ""

# ─── Final Result ─────────────────────────────────────────────────────────────

echo "=== DB Validation Summary ==="
printf '%s\n' "${STEP_RESULTS[@]}"
echo ""

if [ "$OVERALL" = "PASSED" ]; then
  echo "DB validate: PASSED"
  echo "Sign-off:    $SIGNOFF_FILE"
else
  echo "DB validate: FAILED — resolve items above"
  echo "Sign-off:    $SIGNOFF_FILE"
  exit 1
fi
