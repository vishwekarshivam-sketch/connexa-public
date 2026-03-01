#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

if [ -z "${STAGING_BASE_URL:-}" ] || [ -z "${STAGING_USER_JWT:-}" ] || [ -z "${STAGING_POOL_ID:-}" ]; then
  echo "Missing one of: STAGING_BASE_URL, STAGING_USER_JWT, STAGING_POOL_ID"
  exit 1
fi

OUT_FILE="artifacts/pool-b-staging-api-smoke-$(date +%Y%m%d-%H%M%S).log"

auth_header="Authorization: Bearer ${STAGING_USER_JWT}"
json_header="Content-Type: application/json"
failed=0

run_request() {
  local label="$1"
  shift
  local tmp
  tmp="$(mktemp)"
  local status
  status="$(curl -sS -o "$tmp" -w "%{http_code}" "$@" || true)"
  echo "$label (http ${status})" | tee -a "$OUT_FILE"
  cat "$tmp" | tee -a "$OUT_FILE"
  echo "" | tee -a "$OUT_FILE"
  RESPONSE_STATUS="$status"
  RESPONSE_BODY="$(cat "$tmp")"
  rm -f "$tmp"
}

echo "[1/6] weekly stats GET" | tee -a "$OUT_FILE"
run_request "[1/6] weekly stats GET" -H "$auth_header" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/weekly-stats"
if [ "$RESPONSE_STATUS" != "200" ]; then
  echo "[fail] [1/6] expected http 200" | tee -a "$OUT_FILE"
  failed=1
fi

run_request "[2/6] boss GET" -H "$auth_header" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
if [ "$RESPONSE_STATUS" != "200" ]; then
  echo "[fail] [2/6] expected http 200" | tee -a "$OUT_FILE"
  failed=1
fi

run_request "[3/6] boss progress (+5) POST" -X POST -H "$auth_header" -H "$json_header" \
  -d '{"action":"progress","delta":5}' \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
if [ "$RESPONSE_STATUS" = "200" ]; then
  echo "[ok] [3/6] progress accepted" | tee -a "$OUT_FILE"
elif [ "$RESPONSE_STATUS" = "400" ] && printf "%s" "$RESPONSE_BODY" | grep -q "No active boss to update."; then
  echo "[ok] [3/6] no active boss (acceptable for archived/none state)" | tee -a "$OUT_FILE"
else
  echo "[fail] [3/6] unexpected response for boss progress" | tee -a "$OUT_FILE"
  failed=1
fi

run_request "[4/6] existing sessions route smoke GET (expect app-specific response)" -H "$auth_header" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}"
if [ "$RESPONSE_STATUS" != "200" ]; then
  echo "[fail] [4/6] expected http 200" | tee -a "$OUT_FILE"
  failed=1
fi

run_request "[5/6] boss archive POST (anchor-only; non-anchor should fail cleanly)" -X POST -H "$auth_header" -H "$json_header" \
  -d '{"action":"archive"}' \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
if [ "$RESPONSE_STATUS" = "200" ]; then
  echo "[ok] [5/6] archive accepted (anchor flow)" | tee -a "$OUT_FILE"
elif [ "$RESPONSE_STATUS" = "403" ]; then
  echo "[ok] [5/6] archive denied for non-anchor (expected guard)" | tee -a "$OUT_FILE"
else
  echo "[fail] [5/6] unexpected response for archive" | tee -a "$OUT_FILE"
  failed=1
fi

run_request "[6/6] boss GET (post-action state)" -H "$auth_header" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}/boss"
if [ "$RESPONSE_STATUS" != "200" ]; then
  echo "[fail] [6/6] expected http 200" | tee -a "$OUT_FILE"
  failed=1
fi

# [7/7] Optional: weekend drop job health check (requires service_role access to Supabase REST)
# Set STAGING_SUPABASE_URL (project REST URL, e.g. https://<ref>.supabase.co)
# and STAGING_SUPABASE_SERVICE_KEY (service_role key) to enable this check.
if [ -n "${STAGING_SUPABASE_URL:-}" ] && [ -n "${STAGING_SUPABASE_SERVICE_KEY:-}" ]; then
  echo "[7/7] weekend drop job health check" | tee -a "$OUT_FILE"
  job_tmp="$(mktemp)"
  job_status="$(curl -sS -o "$job_tmp" -w "%{http_code}" \
    -H "apikey: ${STAGING_SUPABASE_SERVICE_KEY}" \
    -H "Authorization: Bearer ${STAGING_SUPABASE_SERVICE_KEY}" \
    -H "Content-Type: application/json" \
    -X POST \
    "${STAGING_SUPABASE_URL}/rest/v1/rpc/check_weekend_drop_jobs" || true)"
  job_body="$(cat "$job_tmp")"
  rm -f "$job_tmp"
  echo "[7/7] http ${job_status}" | tee -a "$OUT_FILE"
  echo "$job_body" | tee -a "$OUT_FILE"
  echo "" | tee -a "$OUT_FILE"
  if [ "$job_status" != "200" ]; then
    echo "[fail] [7/7] RPC check_weekend_drop_jobs returned http ${job_status}" | tee -a "$OUT_FILE"
    failed=1
  elif printf '%s' "$job_body" | grep -q '"exists":false'; then
    echo "[fail] [7/7] one or more weekend drop jobs are missing from cron.job" | tee -a "$OUT_FILE"
    failed=1
  else
    echo "[ok] [7/7] both weekend drop jobs present" | tee -a "$OUT_FILE"
  fi
else
  echo "[skip] [7/7] weekend drop job check skipped (STAGING_SUPABASE_URL or STAGING_SUPABASE_SERVICE_KEY not set)" | tee -a "$OUT_FILE"
fi

echo "API smoke complete. Log: $OUT_FILE"

if [ "$failed" -ne 0 ]; then
  if grep -q '"error":"Unauthorized"' "$OUT_FILE"; then
    echo "Hint: Unauthorized -> refresh STAGING_USER_JWT in the same shell." | tee -a "$OUT_FILE"
  fi
  if grep -q '"error":"Pool B V2 is disabled"' "$OUT_FILE"; then
    echo "Hint: Pool B V2 disabled -> check NEXT_PUBLIC_POOL_B_V2_ENABLED, POOL_B_V2_ROLLOUT_PERCENT, POOL_B_V2_ALLOWLIST + redeploy." | tee -a "$OUT_FILE"
  fi
  exit 1
fi
