#!/usr/bin/env bash
set -euo pipefail

# Rollback runbook: artifacts/pool-b-release-signoff-2026-03-01.md

# Usage:
#   ./scripts/poolb-release/01-preflight.sh            # smoke scope (default)
#   ./scripts/poolb-release/01-preflight.sh smoke
#   ./scripts/poolb-release/01-preflight.sh db         # db-only scope
#   ./scripts/poolb-release/01-preflight.sh full       # smoke + db scope
SCOPE="${1:-smoke}"

echo "Pool B release preflight"
echo "========================"
echo "scope: $SCOPE"

missing=0

need_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "[missing] command: $1"
    missing=1
  else
    echo "[ok] command: $1"
  fi
}

need_env() {
  if [ -z "${!1:-}" ]; then
    echo "[missing] env: $1"
    missing=1
  else
    echo "[ok] env: $1"
  fi
}

need_cmd supabase
need_cmd curl
need_cmd jq

needs_smoke_env=0
needs_db_env=0

case "$SCOPE" in
  smoke)
    needs_smoke_env=1
    ;;
  db)
    needs_db_env=1
    ;;
  full)
    needs_smoke_env=1
    needs_db_env=1
    ;;
  *)
    echo "[invalid] scope must be one of: smoke, db, full"
    exit 1
    ;;
esac

if [ "$needs_db_env" -eq 1 ]; then
  need_env SUPABASE_ACCESS_TOKEN
  need_env STAGING_PROJECT_REF
  need_env STAGING_DB_PASSWORD
fi

if [ "$needs_smoke_env" -eq 1 ]; then
  need_env STAGING_BASE_URL
  need_env STAGING_USER_JWT
  need_env STAGING_POOL_ID
  # If STAGING_PROJECT_REF is present, issuer can be verified.
  if [ -n "${STAGING_PROJECT_REF:-}" ]; then
    echo "[ok] env: STAGING_PROJECT_REF (optional for smoke issuer check)"
  else
    echo "[warn] env: STAGING_PROJECT_REF missing; smoke JWT issuer match check will be skipped"
  fi
fi

validate_jwt() {
  local token="$1"
  local ref="${2:-}"
  local decoded exp iss now
  decoded="$(node -e '
const token = process.argv[1] || "";
try {
  const p = token.split(".")[1];
  const b64 = p.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (p.length % 4)) % 4);
  const json = JSON.parse(Buffer.from(b64, "base64").toString("utf8"));
  process.stdout.write(JSON.stringify({ exp: json.exp || null, iss: json.iss || null }));
} catch {
  process.exit(1);
}
' "$token" 2>/dev/null || true)"

  if [ -z "$decoded" ]; then
    echo "[invalid] STAGING_USER_JWT: cannot decode payload"
    missing=1
    return
  fi

  exp="$(printf '%s' "$decoded" | jq -r '.exp // empty')"
  iss="$(printf '%s' "$decoded" | jq -r '.iss // empty')"
  now="$(date +%s)"

  if [ -z "$exp" ] || [ "$exp" = "null" ]; then
    echo "[invalid] STAGING_USER_JWT: missing exp"
    missing=1
    return
  fi

  if [ "$now" -ge "$exp" ]; then
    echo "[invalid] STAGING_USER_JWT: token is expired"
    echo "         exp=$(date -r "$exp" '+%Y-%m-%d %H:%M:%S %Z') now=$(date '+%Y-%m-%d %H:%M:%S %Z')"
    missing=1
  else
    echo "[ok] STAGING_USER_JWT: not expired"
  fi

  if [ -n "$ref" ]; then
    if [ -n "$iss" ] && ! printf '%s' "$iss" | grep -q "${ref}\.supabase\.co/auth/v1"; then
      echo "[invalid] STAGING_USER_JWT: issuer does not match project ref"
      echo "         iss=$iss expected_ref=$ref"
      missing=1
    else
      echo "[ok] STAGING_USER_JWT: issuer matches project ref"
    fi
  else
    echo "[warn] STAGING_USER_JWT: issuer check skipped (STAGING_PROJECT_REF not set)"
  fi
}

if [ "$missing" -ne 0 ]; then
  echo ""
  echo "Preflight failed. Fill missing commands/env vars first."
  exit 1
fi

if [ "$needs_smoke_env" -eq 1 ]; then
  validate_jwt "${STAGING_USER_JWT:-}" "${STAGING_PROJECT_REF:-}"
fi

if [ "$missing" -ne 0 ]; then
  echo ""
  echo "Preflight failed. Fix invalid env values."
  exit 1
fi

echo ""
echo "Preflight passed."
