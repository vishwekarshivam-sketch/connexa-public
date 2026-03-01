#!/usr/bin/env bash
# ─── Pool B Staging API Smoke ────────────────────────────────────────────────
# Runs a deterministic pass/fail smoke against the staging API.
#
# Section A (1–6): Core API happy-path checks (valid authenticated member).
# Section B (7–9): Security boundary checks (unauthenticated → must 401).
#
# Required env:
#   STAGING_BASE_URL    — e.g. https://connexa-staging.vercel.app
#   STAGING_USER_JWT    — valid JWT for a Pool B member
#   STAGING_POOL_ID     — UUID of the pool the JWT user belongs to
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

if [ -z "${STAGING_BASE_URL:-}" ] || [ -z "${STAGING_USER_JWT:-}" ] || [ -z "${STAGING_POOL_ID:-}" ]; then
  echo "Missing one of: STAGING_BASE_URL, STAGING_USER_JWT, STAGING_POOL_ID"
  exit 1
fi

OUT_FILE="artifacts/pool-b-staging-api-smoke-$(date +%Y%m%d-%H%M%S).log"
mkdir -p artifacts

auth_header="Authorization: Bearer ${STAGING_USER_JWT}"
json_header="Content-Type: application/json"

pass_count=0
fail_count=0

# ─── Helpers ─────────────────────────────────────────────────────────────────

run_request() {
  local label="$1"; shift
  local tmp; tmp="$(mktemp)"
  local status
  status="$(curl -sS -o "$tmp" -w "%{http_code}" "$@" || true)"
  echo "${label} (http ${status})" | tee -a "$OUT_FILE"
  cat "$tmp" | tee -a "$OUT_FILE"
  echo "" | tee -a "$OUT_FILE"
  RESPONSE_STATUS="$status"
  RESPONSE_BODY="$(cat "$tmp")"
  rm -f "$tmp"
}

check_inline_hints() {
  local body="$1"
  local status="$2"
  if [ "$status" = "401" ] && printf '%s' "$body" | grep -q '"Unauthorized"'; then
    echo "  Hint: 401 Unauthorized → STAGING_USER_JWT may be expired. Refresh it in the same shell." | tee -a "$OUT_FILE"
  fi
  if printf '%s' "$body" | grep -q '"Pool B V2 is disabled"'; then
    echo "  Hint: Pool B V2 disabled → check NEXT_PUBLIC_POOL_B_V2_ENABLED, POOL_B_V2_ROLLOUT_PERCENT," | tee -a "$OUT_FILE"
    echo "         POOL_B_V2_ALLOWLIST on the Vercel staging deployment, then redeploy." | tee -a "$OUT_FILE"
  fi
}

pass() {
  local label="$1"; local detail="${2:-}"
  echo "  [ok] ${label}${detail:+ — ${detail}}" | tee -a "$OUT_FILE"
  pass_count=$((pass_count + 1))
}

fail() {
  local label="$1"; local detail="${2:-}"
  echo "  [fail] ${label}${detail:+ — ${detail}}" | tee -a "$OUT_FILE"
  fail_count=$((fail_count + 1))
  check_inline_hints "$RESPONSE_BODY" "$RESPONSE_STATUS"
}

# ─── Section A: Happy-path (authenticated member) ────────────────────────────

echo "=== Section A: Happy-path (authenticated member) ===" | tee -a "$OUT_FILE"
echo "" | tee -a "$OUT_FILE"

# [1/9] Weekly stats GET
run_request "[1/9] weekly stats GET" -H "$auth_header" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/weekly-stats"
if [ "$RESPONSE_STATUS" = "200" ]; then
  pass "[1/9] weekly stats GET" "200"
else
  fail "[1/9] weekly stats GET" "expected 200, got ${RESPONSE_STATUS}"
fi

# [2/9] Pool bundle GET
run_request "[2/9] pool bundle GET" -H "$auth_header" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}"
if [ "$RESPONSE_STATUS" = "200" ]; then
  pass "[2/9] pool bundle GET" "200"
else
  fail "[2/9] pool bundle GET" "expected 200, got ${RESPONSE_STATUS}"
fi

# [3/9] Boss GET
run_request "[3/9] boss GET" -H "$auth_header" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
if [ "$RESPONSE_STATUS" = "200" ]; then
  pass "[3/9] boss GET" "200"
else
  fail "[3/9] boss GET" "expected 200, got ${RESPONSE_STATUS}"
fi

# [4/9] Boss progress POST (+5) — 200 if boss active, 400 with known message if no boss
run_request "[4/9] boss progress POST (+5)" -X POST -H "$auth_header" -H "$json_header" \
  -d '{"action":"progress","delta":5}' \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
if [ "$RESPONSE_STATUS" = "200" ]; then
  pass "[4/9] boss progress POST" "200 — boss updated"
elif [ "$RESPONSE_STATUS" = "400" ] && printf '%s' "$RESPONSE_BODY" | grep -qi "no active boss"; then
  pass "[4/9] boss progress POST" "400 no-active-boss (acceptable — no boss currently summoned)"
else
  fail "[4/9] boss progress POST" "unexpected ${RESPONSE_STATUS}"
fi

# [5/9] Boss archive POST — 200 if anchor, 403 if non-anchor; both are valid security states
run_request "[5/9] boss archive POST (anchor-only guard)" -X POST -H "$auth_header" -H "$json_header" \
  -d '{"action":"archive"}' \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
if [ "$RESPONSE_STATUS" = "200" ]; then
  pass "[5/9] boss archive POST" "200 — anchor flow"
elif [ "$RESPONSE_STATUS" = "403" ]; then
  pass "[5/9] boss archive POST" "403 — non-anchor correctly blocked"
elif [ "$RESPONSE_STATUS" = "404" ]; then
  pass "[5/9] boss archive POST" "404 — no boss to archive (acceptable)"
else
  fail "[5/9] boss archive POST" "expected 200/403/404, got ${RESPONSE_STATUS}"
fi

# [6/9] Boss GET post-action state
run_request "[6/9] boss GET (post-action state)" -H "$auth_header" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
if [ "$RESPONSE_STATUS" = "200" ]; then
  pass "[6/9] boss GET post-action" "200"
else
  fail "[6/9] boss GET post-action" "expected 200, got ${RESPONSE_STATUS}"
fi

echo "" | tee -a "$OUT_FILE"

# ─── Section B: Security boundary checks (unauthenticated → must 401) ────────

echo "=== Section B: Security boundary (no auth → must 401) ===" | tee -a "$OUT_FILE"
echo "" | tee -a "$OUT_FILE"

# [7/9] No-auth pool bundle → 401
run_request "[7/9] pool bundle GET (no auth)" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}"
if [ "$RESPONSE_STATUS" = "401" ]; then
  pass "[7/9] no-auth pool bundle" "401 — auth guard in place"
else
  fail "[7/9] no-auth pool bundle" "expected 401, got ${RESPONSE_STATUS} — auth guard missing or misconfigured"
fi

# [8/9] No-auth boss GET → 401
run_request "[8/9] boss GET (no auth)" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
if [ "$RESPONSE_STATUS" = "401" ]; then
  pass "[8/9] no-auth boss GET" "401 — auth guard in place"
else
  fail "[8/9] no-auth boss GET" "expected 401, got ${RESPONSE_STATUS} — auth guard missing or misconfigured"
fi

# [9/9] No-auth sessions POST → 401
run_request "[9/9] sessions POST (no auth)" -X POST -H "$json_header" \
  -d "{\"poolId\":\"${STAGING_POOL_ID}\",\"topic\":\"smoke test\",\"minutes\":25}" \
  "${STAGING_BASE_URL}/api/pool-b/sessions"
if [ "$RESPONSE_STATUS" = "401" ]; then
  pass "[9/9] no-auth sessions POST" "401 — auth guard in place"
else
  fail "[9/9] no-auth sessions POST" "expected 401, got ${RESPONSE_STATUS} — auth guard missing or misconfigured"
fi

echo "" | tee -a "$OUT_FILE"

# ─── Summary ─────────────────────────────────────────────────────────────────

total=$((pass_count + fail_count))
echo "=== Smoke Summary ===" | tee -a "$OUT_FILE"
echo "  passed: ${pass_count}/${total}" | tee -a "$OUT_FILE"
echo "  failed: ${fail_count}/${total}" | tee -a "$OUT_FILE"
echo "  log:    ${OUT_FILE}" | tee -a "$OUT_FILE"
echo "" | tee -a "$OUT_FILE"

if [ "$fail_count" -ne 0 ]; then
  echo "Smoke: FAILED" | tee -a "$OUT_FILE"
  exit 1
else
  echo "Smoke: PASSED" | tee -a "$OUT_FILE"
fi
