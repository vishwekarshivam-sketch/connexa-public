#!/usr/bin/env bash
# ─── Task 12: Production Runtime Verification ─────────────────────────────────
# Conservative read-only production smoke. Validates the deployment without
# causing any state mutations.
#
# Section A (1–4): Authenticated GET checks → 200
# Section B (5–7): Unauthenticated GET checks → 401 (auth guard active in prod)
# Section C:       Error-rate comparison note (manual step — Vercel logs)
#
# THIS SCRIPT MAKES NO WRITE REQUESTS. All POST/PUT actions are excluded.
#
# Usage:
#   ./scripts/poolb-release/12-production-runtime-verify.sh
#
# Required env:
#   PROD_BASE_URL    — e.g. https://connexa.vercel.app  (must NOT match staging)
#   PROD_USER_JWT    — valid JWT for a Pool B member on production
#   PROD_POOL_ID     — pool UUID the JWT user belongs to (production pool)
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

if [ -z "${PROD_BASE_URL:-}" ] || [ -z "${PROD_USER_JWT:-}" ] || [ -z "${PROD_POOL_ID:-}" ]; then
  echo "Missing one of: PROD_BASE_URL, PROD_USER_JWT, PROD_POOL_ID"
  exit 1
fi

# Safety check: refuse to run if PROD_BASE_URL looks like staging
if printf '%s' "$PROD_BASE_URL" | grep -qi 'staging'; then
  echo "[error] PROD_BASE_URL contains 'staging' — this looks like a staging URL."
  echo "        Set PROD_BASE_URL to the production URL."
  exit 1
fi

TIMESTAMP="$(date -u +%Y%m%d-%H%M%S)"
OUT_FILE="artifacts/pool-b-production-smoke-${TIMESTAMP}.log"
SIGNOFF_FILE="artifacts/phase3-12-production-runtime-signoff-${TIMESTAMP}.md"
mkdir -p artifacts

auth_header="Authorization: Bearer ${PROD_USER_JWT}"

pass_count=0
fail_count=0

# ─── Helpers ──────────────────────────────────────────────────────────────────

run_request() {
  local label="$1"; shift
  local tmp; tmp="$(mktemp)"
  local status
  status="$(curl -sS -o "$tmp" -w "%{http_code}" "$@" || true)"
  echo "${label} (http ${status})" | tee -a "$OUT_FILE"
  # In production, do NOT print raw response body (may contain user data).
  echo "  response: [omitted from terminal — see log]" | tee -a "$OUT_FILE"
  cat "$tmp" >> "$OUT_FILE"
  echo "" >> "$OUT_FILE"
  RESPONSE_STATUS="$status"
  rm -f "$tmp"
}

pass() {
  local label="$1"; local detail="${2:-}"
  echo "  [ok]   ${label}${detail:+ — ${detail}}" | tee -a "$OUT_FILE"
  pass_count=$((pass_count + 1))
}

fail() {
  local label="$1"; local detail="${2:-}"
  echo "  [fail] ${label}${detail:+ — ${detail}}" | tee -a "$OUT_FILE"
  fail_count=$((fail_count + 1))
}

echo "" | tee -a "$OUT_FILE"
echo "=== Task 12: Production Runtime Verification ===" | tee -a "$OUT_FILE"
echo "timestamp: $TIMESTAMP" | tee -a "$OUT_FILE"
echo "base_url:  $PROD_BASE_URL" | tee -a "$OUT_FILE"
echo "pool_id:   $PROD_POOL_ID" | tee -a "$OUT_FILE"
echo "" | tee -a "$OUT_FILE"

# ─── Section A: Authenticated GETs → 200 ─────────────────────────────────────

echo "=== Section A: Authenticated GETs → 200 ===" | tee -a "$OUT_FILE"
echo "" | tee -a "$OUT_FILE"

# [1/7] Pool bundle
run_request "[1/7] pool bundle GET" -H "$auth_header" \
  "${PROD_BASE_URL}/api/pool-b/pools/${PROD_POOL_ID}"
if [ "$RESPONSE_STATUS" = "200" ]; then
  pass "[1/7] pool bundle GET" "200"
else
  fail "[1/7] pool bundle GET" "expected 200, got ${RESPONSE_STATUS}"
fi

# [2/7] Weekly stats
run_request "[2/7] weekly stats GET" -H "$auth_header" \
  "${PROD_BASE_URL}/api/pool-b/pools/${PROD_POOL_ID}/weekly-stats"
if [ "$RESPONSE_STATUS" = "200" ]; then
  pass "[2/7] weekly stats GET" "200"
else
  fail "[2/7] weekly stats GET" "expected 200, got ${RESPONSE_STATUS}"
fi

# [3/7] Boss GET
run_request "[3/7] boss GET" -H "$auth_header" \
  "${PROD_BASE_URL}/api/pool-b/pools/${PROD_POOL_ID}/boss"
if [ "$RESPONSE_STATUS" = "200" ]; then
  pass "[3/7] boss GET" "200"
else
  fail "[3/7] boss GET" "expected 200, got ${RESPONSE_STATUS}"
fi

# [4/7] Sessions list
run_request "[4/7] sessions list GET" -H "$auth_header" \
  "${PROD_BASE_URL}/api/pool-b/sessions"
if [ "$RESPONSE_STATUS" = "200" ]; then
  pass "[4/7] sessions list GET" "200"
else
  fail "[4/7] sessions list GET" "expected 200, got ${RESPONSE_STATUS}"
fi

echo "" | tee -a "$OUT_FILE"

# ─── Section B: Unauthenticated GETs → 401 ───────────────────────────────────

echo "=== Section B: Unauthenticated GETs → 401 ===" | tee -a "$OUT_FILE"
echo "" | tee -a "$OUT_FILE"

# [5/7] No-auth pool bundle
run_request "[5/7] pool bundle GET (no auth)" \
  "${PROD_BASE_URL}/api/pool-b/pools/${PROD_POOL_ID}"
if [ "$RESPONSE_STATUS" = "401" ]; then
  pass "[5/7] no-auth pool bundle" "401 — auth guard active"
else
  fail "[5/7] no-auth pool bundle" "expected 401, got ${RESPONSE_STATUS} — CRITICAL: auth guard may be broken"
fi

# [6/7] No-auth boss GET
run_request "[6/7] boss GET (no auth)" \
  "${PROD_BASE_URL}/api/pool-b/pools/${PROD_POOL_ID}/boss"
if [ "$RESPONSE_STATUS" = "401" ]; then
  pass "[6/7] no-auth boss GET" "401 — auth guard active"
else
  fail "[6/7] no-auth boss GET" "expected 401, got ${RESPONSE_STATUS} — CRITICAL: auth guard may be broken"
fi

# [7/7] No-auth weekly stats
run_request "[7/7] weekly stats GET (no auth)" \
  "${PROD_BASE_URL}/api/pool-b/pools/${PROD_POOL_ID}/weekly-stats"
if [ "$RESPONSE_STATUS" = "401" ]; then
  pass "[7/7] no-auth weekly stats" "401 — auth guard active"
else
  fail "[7/7] no-auth weekly stats" "expected 401, got ${RESPONSE_STATUS} — CRITICAL: auth guard may be broken"
fi

echo "" | tee -a "$OUT_FILE"

# ─── Summary ──────────────────────────────────────────────────────────────────

total=$((pass_count + fail_count))
echo "=== Production Smoke Summary ===" | tee -a "$OUT_FILE"
echo "  passed: ${pass_count}/${total}" | tee -a "$OUT_FILE"
echo "  failed: ${fail_count}/${total}" | tee -a "$OUT_FILE"
echo "  log:    ${OUT_FILE}" | tee -a "$OUT_FILE"
echo "" | tee -a "$OUT_FILE"

OVERALL="PASSED"
if [ "$fail_count" -ne 0 ]; then
  OVERALL="FAILED"
fi

# ─── Generate Sign-off Artifact ───────────────────────────────────────────────

cat > "$SIGNOFF_FILE" << ARTIFACT
# Phase 3 — Task 12: Production Runtime Verification Sign-off
**Date:** $(date -u '+%Y-%m-%d %H:%M:%S UTC')
**Base URL:** ${PROD_BASE_URL}
**Pool ID:** ${PROD_POOL_ID}

## Results

| Checks | Count |
|---|---|
| Passed | ${pass_count}/${total} |
| Failed | ${fail_count}/${total} |

## Section A — Authenticated GETs
- GET /pools/:id
- GET /pools/:id/weekly-stats
- GET /pools/:id/boss
- GET /sessions

## Section B — Unauthenticated GETs (auth guard)
- GET /pools/:id (no auth)
- GET /pools/:id/boss (no auth)
- GET /pools/:id/weekly-stats (no auth)

## Section C — Error Rate Comparison (manual)
- [ ] Check Vercel runtime logs for the 15 min window post-deployment.
- [ ] Confirm no sustained 4xx/5xx rate increase vs pre-deployment baseline.
- [ ] Review any \`auth_failed\` or \`forbidden\` spikes in structured logs.

## Log Reference
- Smoke log: ${OUT_FILE}

## Overall: ${OVERALL}
ARTIFACT

echo "Production smoke: ${OVERALL}" | tee -a "$OUT_FILE"
echo "Sign-off:         $SIGNOFF_FILE"

if [ "$fail_count" -ne 0 ]; then
  exit 1
fi
