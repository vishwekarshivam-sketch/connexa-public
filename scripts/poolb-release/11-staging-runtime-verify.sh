#!/usr/bin/env bash
# ─── Task 11: Staging Runtime Verification ────────────────────────────────────
# Full staging runtime gate:
#   Step 1 — Preflight (JWT validation + env check)
#   Step 2 — API smoke (9 checks: happy-path + auth boundary)
#   Step 3 — Security regression (17 checks: auth completeness + role gates)
#   Step 4 — Generate verification artifact
#
# Usage:
#   ./scripts/poolb-release/11-staging-runtime-verify.sh
#
# Required env:
#   STAGING_BASE_URL    — e.g. https://connexa-staging.vercel.app
#   STAGING_USER_JWT    — valid JWT for a Pool B member
#   STAGING_POOL_ID     — pool UUID the JWT user belongs to
#   STAGING_PROJECT_REF — for JWT issuer validation (optional but recommended)
#
# Optional env (expands security regression coverage):
#   STAGING_NONMEMBER_JWT — JWT for a user NOT in STAGING_POOL_ID
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

if [ -z "${STAGING_BASE_URL:-}" ] || [ -z "${STAGING_USER_JWT:-}" ] || [ -z "${STAGING_POOL_ID:-}" ]; then
  echo "Missing one of: STAGING_BASE_URL, STAGING_USER_JWT, STAGING_POOL_ID"
  exit 1
fi

TIMESTAMP="$(date -u +%Y%m%d-%H%M%S)"
SIGNOFF_FILE="artifacts/phase3-11-staging-runtime-signoff-${TIMESTAMP}.md"
mkdir -p artifacts

echo ""
echo "=== Task 11: Staging Runtime Verification ==="
echo "timestamp: $TIMESTAMP"
echo "base_url:  $STAGING_BASE_URL"
echo "pool_id:   $STAGING_POOL_ID"
echo ""

STEP_RESULTS=()

# ─── Step 1: Preflight ────────────────────────────────────────────────────────

echo "--- Step 1: Preflight ---"
PREFLIGHT_EXIT=0
./scripts/poolb-release/01-preflight.sh smoke 2>&1 || PREFLIGHT_EXIT=$?

if [ "$PREFLIGHT_EXIT" -eq 0 ]; then
  echo "[pass] Step 1 — preflight passed"
  STEP_RESULTS+=("- [x] Step 1 Preflight: PASSED")
else
  echo "[fail] Step 1 — preflight failed (exit ${PREFLIGHT_EXIT})"
  STEP_RESULTS+=("- [ ] Step 1 Preflight: FAILED — JWT may be expired or env vars missing")
  echo ""
  echo "Runtime verify: FAILED at step 1 — fix preflight errors before continuing"
  exit 1
fi
echo ""

# ─── Step 2: API Smoke ────────────────────────────────────────────────────────

echo "--- Step 2: API Smoke (9 checks) ---"
SMOKE_EXIT=0
./scripts/poolb-release/03-staging-api-smoke.sh 2>&1 || SMOKE_EXIT=$?

if [ "$SMOKE_EXIT" -eq 0 ]; then
  echo "[pass] Step 2 — smoke passed"
  STEP_RESULTS+=("- [x] Step 2 API Smoke (9 checks): PASSED")
else
  echo "[fail] Step 2 — smoke failed (exit ${SMOKE_EXIT})"
  STEP_RESULTS+=("- [ ] Step 2 API Smoke (9 checks): FAILED — see smoke log in artifacts/")
fi
echo ""

# ─── Step 3: Security Regression ─────────────────────────────────────────────

echo "--- Step 3: Security Regression (17 checks) ---"
REGRESSION_EXIT=0
./scripts/security-regression/01-security-regression.sh 2>&1 || REGRESSION_EXIT=$?

if [ "$REGRESSION_EXIT" -eq 0 ]; then
  echo "[pass] Step 3 — security regression passed"
  NONMEMBER_NOTE=""
  if [ -z "${STAGING_NONMEMBER_JWT:-}" ]; then
    NONMEMBER_NOTE=" (Section B skipped — STAGING_NONMEMBER_JWT not set)"
  fi
  STEP_RESULTS+=("- [x] Step 3 Security Regression (17 checks): PASSED${NONMEMBER_NOTE}")
else
  echo "[fail] Step 3 — security regression failed (exit ${REGRESSION_EXIT})"
  STEP_RESULTS+=("- [ ] Step 3 Security Regression (17 checks): FAILED — see regression log in artifacts/")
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

# Most recent log files for reference
LATEST_SMOKE="$(ls artifacts/pool-b-staging-api-smoke-*.log 2>/dev/null | sort | tail -1 || echo '(none)')"
LATEST_REGRESSION="$(ls artifacts/pool-b-security-regression-*.log 2>/dev/null | sort | tail -1 || echo '(none)')"

cat > "$SIGNOFF_FILE" << ARTIFACT
# Phase 3 — Task 11: Staging Runtime Verification Sign-off
**Date:** $(date -u '+%Y-%m-%d %H:%M:%S UTC')
**Base URL:** ${STAGING_BASE_URL}
**Pool ID:** ${STAGING_POOL_ID}
**Non-member JWT:** $([ -n "${STAGING_NONMEMBER_JWT:-}" ] && echo "set (Section B ran)" || echo "not set (Section B skipped)")

## Steps

$(printf '%s\n' "${STEP_RESULTS[@]}")

## Log References
- Smoke log:      ${LATEST_SMOKE}
- Regression log: ${LATEST_REGRESSION}

## Next Steps

$(if [ "$OVERALL" = "PASSED" ]; then
  echo "Staging gate is clear."
  echo ""
  echo "$([ -z "${STAGING_NONMEMBER_JWT:-}" ] && echo "Recommendation: re-run with STAGING_NONMEMBER_JWT set to fully exercise Section B (non-member 403 checks).")"
  echo ""
  echo "Proceed to Task 12: Production Runtime Verification after merging + deploying to production."
  echo ""
  echo "\`\`\`bash"
  echo "export PROD_BASE_URL=..."
  echo "export PROD_USER_JWT=..."
  echo "export PROD_POOL_ID=..."
  echo "npm run release:poolb:prod:verify"
  echo "\`\`\`"
else
  echo "Staging runtime gate is NOT clear. Resolve all failed steps before deploying to production."
fi)

## Overall: ${OVERALL}
ARTIFACT

echo "[pass] Step 4 — sign-off artifact: $SIGNOFF_FILE"
echo ""

# ─── Final Result ─────────────────────────────────────────────────────────────

echo "=== Staging Runtime Verification Summary ==="
printf '%s\n' "${STEP_RESULTS[@]}"
echo ""

if [ "$OVERALL" = "PASSED" ]; then
  echo "Runtime verify: PASSED"
  echo "Sign-off:       $SIGNOFF_FILE"
else
  echo "Runtime verify: FAILED — resolve items above before deploying to production"
  echo "Sign-off:       $SIGNOFF_FILE"
  exit 1
fi
