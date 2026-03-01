#!/usr/bin/env bash
# ─── Pool B Security Regression Test Matrix ───────────────────────────────────
# Validates auth, membership, and role enforcement on every Pool B API endpoint.
#
# Section A (1–11):  No-auth → must 401  (all Pool B endpoints)
# Section B (12–15): Non-member → must 403  (requires STAGING_NONMEMBER_JWT)
# Section C (16–17): Role gate — non-anchor ops → must 403  (informational)
#
# Required env:
#   STAGING_BASE_URL    — e.g. https://connexa-staging.vercel.app
#   STAGING_USER_JWT    — valid JWT for a Pool B member (ideally non-anchor)
#   STAGING_POOL_ID     — UUID of the pool STAGING_USER_JWT belongs to
#
# Optional env (enables additional sections):
#   STAGING_NONMEMBER_JWT — JWT for a user who is NOT in STAGING_POOL_ID (enables Section B)
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

if [ -z "${STAGING_BASE_URL:-}" ] || [ -z "${STAGING_USER_JWT:-}" ] || [ -z "${STAGING_POOL_ID:-}" ]; then
  echo "Missing one of: STAGING_BASE_URL, STAGING_USER_JWT, STAGING_POOL_ID"
  exit 1
fi

OUT_FILE="artifacts/pool-b-security-regression-$(date +%Y%m%d-%H%M%S).log"
mkdir -p artifacts

auth_header="Authorization: Bearer ${STAGING_USER_JWT}"
json_header="Content-Type: application/json"

pass_count=0
fail_count=0
skip_count=0

# ─── Helpers ──────────────────────────────────────────────────────────────────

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

skip() {
  local label="$1"; local reason="${2:-}"
  echo "  [skip] ${label}${reason:+ — ${reason}}" | tee -a "$OUT_FILE"
  skip_count=$((skip_count + 1))
}

check_401() {
  local label="$1"
  if [ "$RESPONSE_STATUS" = "401" ]; then
    pass "$label" "401 — auth guard in place"
  else
    fail "$label" "expected 401, got ${RESPONSE_STATUS} — auth guard missing or misconfigured"
  fi
}

check_403() {
  local label="$1"
  if [ "$RESPONSE_STATUS" = "403" ]; then
    pass "$label" "403 — access correctly denied"
  else
    fail "$label" "expected 403, got ${RESPONSE_STATUS}"
  fi
}

# ─── Section A: No-auth → 401 (all Pool B endpoints) ─────────────────────────

echo "=== Section A: No-auth → must 401 (all Pool B endpoints) ===" | tee -a "$OUT_FILE"
echo "" | tee -a "$OUT_FILE"

# [1/17] GET /api/pool-b/pools (list)
run_request "[1/17] GET /pools (list, no auth)" \
  "${STAGING_BASE_URL}/api/pool-b/pools"
check_401 "[1/17] GET /pools no-auth"

# [2/17] POST /api/pool-b/pools (create)
run_request "[2/17] POST /pools (create, no auth)" -X POST -H "$json_header" \
  -d '{"name":"test","description":"test"}' \
  "${STAGING_BASE_URL}/api/pool-b/pools"
check_401 "[2/17] POST /pools no-auth"

# [3/17] GET /api/pool-b/pools/:id (bundle)
run_request "[3/17] GET /pools/:id (bundle, no auth)" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}"
check_401 "[3/17] GET /pools/:id no-auth"

# [4/17] GET /api/pool-b/pools/:id/weekly-stats
run_request "[4/17] GET /pools/:id/weekly-stats (no auth)" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/weekly-stats"
check_401 "[4/17] GET /pools/:id/weekly-stats no-auth"

# [5/17] GET /api/pool-b/pools/:id/boss
run_request "[5/17] GET /pools/:id/boss (no auth)" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
check_401 "[5/17] GET /pools/:id/boss no-auth"

# [6/17] POST /api/pool-b/pools/:id/boss (summon action)
run_request "[6/17] POST /pools/:id/boss (no auth)" -X POST -H "$json_header" \
  -d '{"action":"summon","title":"sec-test","targetPoints":100,"durationHours":1}' \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
check_401 "[6/17] POST /pools/:id/boss no-auth"

# [7/17] POST /api/pool-b/pools/:id/join
run_request "[7/17] POST /pools/:id/join (no auth)" -X POST \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/join"
check_401 "[7/17] POST /pools/:id/join no-auth"

# [8/17] POST /api/pool-b/pools/:id/leave
run_request "[8/17] POST /pools/:id/leave (no auth)" -X POST \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/leave"
check_401 "[8/17] POST /pools/:id/leave no-auth"

# [9/17] POST /api/pool-b/pools/:id/charter
run_request "[9/17] POST /pools/:id/charter (no auth)" -X POST -H "$json_header" \
  -d '{"step":"intro"}' \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/charter"
check_401 "[9/17] POST /pools/:id/charter no-auth"

# [10/17] POST /api/pool-b/pools/:id/role
run_request "[10/17] POST /pools/:id/role (no auth)" -X POST -H "$json_header" \
  -d '{"userId":"fake","role":"anchor"}' \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/role"
check_401 "[10/17] POST /pools/:id/role no-auth"

# [11/17] GET /api/pool-b/sessions (list)
run_request "[11/17] GET /sessions (list, no auth)" \
  "${STAGING_BASE_URL}/api/pool-b/sessions"
check_401 "[11/17] GET /sessions no-auth"

echo "" | tee -a "$OUT_FILE"

# ─── Section B: Non-member → 403 (pool membership guard) ─────────────────────

echo "=== Section B: Non-member → must 403 ===" | tee -a "$OUT_FILE"
echo "" | tee -a "$OUT_FILE"

if [ -z "${STAGING_NONMEMBER_JWT:-}" ]; then
  skip "[12–15] Section B skipped" "set STAGING_NONMEMBER_JWT to a JWT for a user not in STAGING_POOL_ID"
  skip_count=$((skip_count + 3))  # account for 4 total (already counted 1 above)
else
  nonmember_header="Authorization: Bearer ${STAGING_NONMEMBER_JWT}"

  # [12/17] Non-member GET pool bundle → 403
  run_request "[12/17] GET /pools/:id (non-member)" -H "$nonmember_header" \
    "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}"
  check_403 "[12/17] non-member GET /pools/:id"

  # [13/17] Non-member GET weekly-stats → 403
  run_request "[13/17] GET /pools/:id/weekly-stats (non-member)" -H "$nonmember_header" \
    "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/weekly-stats"
  check_403 "[13/17] non-member GET /pools/:id/weekly-stats"

  # [14/17] Non-member GET boss → 403
  run_request "[14/17] GET /pools/:id/boss (non-member)" -H "$nonmember_header" \
    "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
  check_403 "[14/17] non-member GET /pools/:id/boss"

  # [15/17] Non-member POST boss progress → 403
  run_request "[15/17] POST /pools/:id/boss (non-member progress)" -X POST \
    -H "$nonmember_header" -H "$json_header" \
    -d '{"action":"progress","delta":1}' \
    "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
  check_403 "[15/17] non-member POST /pools/:id/boss"
fi

echo "" | tee -a "$OUT_FILE"

# ─── Section C: Anchor-only role gate (boss summon/archive) ──────────────────
#
# Uses STAGING_USER_JWT. If the JWT belongs to a non-anchor, summon → 403 confirms
# the role guard. If the JWT happens to be an anchor, this section is informational
# (the anchor summon will succeed or conflict; guard is still present but not tested here).

echo "=== Section C: Anchor-only gate (non-anchor boss ops) ===" | tee -a "$OUT_FILE"
echo "" | tee -a "$OUT_FILE"

# [16/17] Non-anchor summon → 403
run_request "[16/17] POST /pools/:id/boss summon (role gate)" -X POST \
  -H "$auth_header" -H "$json_header" \
  -d '{"action":"summon","title":"sec-test-boss-DO-NOT-MERGE","targetPoints":10,"durationHours":1}' \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
if [ "$RESPONSE_STATUS" = "403" ]; then
  pass "[16/17] boss summon role gate" "403 — non-anchor correctly blocked"
elif [ "$RESPONSE_STATUS" = "201" ] || [ "$RESPONSE_STATUS" = "409" ]; then
  skip "[16/17] boss summon role gate" "user IS anchor (${RESPONSE_STATUS}) — use a non-anchor JWT to test this gate; archiving now if boss was created"
  if [ "$RESPONSE_STATUS" = "201" ]; then
    # Immediately archive to avoid leaving test boss active
    run_request "[cleanup] archive test boss" -X POST \
      -H "$auth_header" -H "$json_header" \
      -d '{"action":"archive"}' \
      "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
    echo "  [cleanup] boss archived (${RESPONSE_STATUS})" | tee -a "$OUT_FILE"
  fi
else
  fail "[16/17] boss summon role gate" "unexpected ${RESPONSE_STATUS}"
fi

# [17/17] Non-anchor archive → 403
run_request "[17/17] POST /pools/:id/boss archive (role gate)" -X POST \
  -H "$auth_header" -H "$json_header" \
  -d '{"action":"archive"}' \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
if [ "$RESPONSE_STATUS" = "403" ]; then
  pass "[17/17] boss archive role gate" "403 — non-anchor correctly blocked"
elif [ "$RESPONSE_STATUS" = "200" ] || [ "$RESPONSE_STATUS" = "404" ]; then
  skip "[17/17] boss archive role gate" "user IS anchor (${RESPONSE_STATUS}) — use a non-anchor JWT to fully exercise this gate"
else
  fail "[17/17] boss archive role gate" "unexpected ${RESPONSE_STATUS}"
fi

echo "" | tee -a "$OUT_FILE"

# ─── Summary ──────────────────────────────────────────────────────────────────

total=$((pass_count + fail_count + skip_count))
echo "=== Security Regression Summary ===" | tee -a "$OUT_FILE"
echo "  passed:  ${pass_count}/${total}" | tee -a "$OUT_FILE"
echo "  failed:  ${fail_count}/${total}" | tee -a "$OUT_FILE"
echo "  skipped: ${skip_count}/${total}" | tee -a "$OUT_FILE"
echo "  log:     ${OUT_FILE}" | tee -a "$OUT_FILE"
echo "" | tee -a "$OUT_FILE"

if [ "$fail_count" -ne 0 ]; then
  echo "Security Regression: FAILED" | tee -a "$OUT_FILE"
  exit 1
else
  echo "Security Regression: PASSED (skips noted above)" | tee -a "$OUT_FILE"
fi
