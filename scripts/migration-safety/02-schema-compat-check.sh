#!/usr/bin/env bash
# ─── Schema Compatibility Check ──────────────────────────────────────────────
# Runs schema-compat-checks.sql against the target Supabase project and
# confirms that every critical column, constraint, trigger, index, and
# RLS setting that the app depends on is present.
# Exits 0 if all checks pass; exits 1 if any fail.
#
# Usage:
#   ./scripts/migration-safety/02-schema-compat-check.sh            # staging
#   ./scripts/migration-safety/02-schema-compat-check.sh staging
#   ./scripts/migration-safety/02-schema-compat-check.sh production
#
# Required env:
#   SUPABASE_ACCESS_TOKEN   — Supabase personal access token
#   STAGING_PROJECT_REF     — project ref for staging target
#   STAGING_DB_PASSWORD     — DB password for staging (for psql connection)
#   PROD_PROJECT_REF        — project ref for production target
#   PROD_DB_PASSWORD        — DB password for production
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

TARGET="${1:-staging}"
TIMESTAMP="$(date -u +%Y%m%d-%H%M%S)"
ARTIFACT_DIR="artifacts"
LOG_FILE="$ARTIFACT_DIR/schema-compat-$TARGET-$TIMESTAMP.log"
SQL_FILE="scripts/migration-safety/schema-compat-checks.sql"

echo "Schema Compatibility Check"
echo "=========================="
echo "target:    $TARGET"
echo "timestamp: $TIMESTAMP"
echo ""

# ─── Resolve env vars ────────────────────────────────────────────────────────
case "$TARGET" in
  staging)
    PROJECT_REF="${STAGING_PROJECT_REF:-}"
    DB_PASSWORD="${STAGING_DB_PASSWORD:-}"
    DB_HOST="${STAGING_DB_HOST:-}"
    DB_PORT="${STAGING_DB_PORT:-}"
    DB_USER="${STAGING_DB_USER:-}"
    ;;
  production)
    PROJECT_REF="${PROD_PROJECT_REF:-}"
    DB_PASSWORD="${PROD_DB_PASSWORD:-}"
    DB_HOST="${PROD_DB_HOST:-}"
    DB_PORT="${PROD_DB_PORT:-}"
    DB_USER="${PROD_DB_USER:-}"
    ;;
  *)
    echo "[error] Unknown target: '$TARGET'. Use 'staging' or 'production'."
    exit 1
    ;;
esac

errors=0
check_env() {
  if [ -z "${!1:-}" ]; then
    echo "[missing] env: $1"
    errors=1
  else
    echo "[ok]      env: $1"
  fi
}

check_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "[missing] cmd: $1"
    errors=1
  else
    echo "[ok]      cmd: $1"
  fi
}

check_cmd supabase
check_cmd psql
check_env SUPABASE_ACCESS_TOKEN

if [ -z "$PROJECT_REF" ]; then
  case "$TARGET" in
    staging)    echo "[missing] env: STAGING_PROJECT_REF" ;;
    production) echo "[missing] env: PROD_PROJECT_REF" ;;
  esac
  errors=1
else
  echo "[ok]      PROJECT_REF=$PROJECT_REF"
fi

if [ -z "$DB_PASSWORD" ]; then
  case "$TARGET" in
    staging)    echo "[missing] env: STAGING_DB_PASSWORD" ;;
    production) echo "[missing] env: PROD_DB_PASSWORD" ;;
  esac
  errors=1
fi

if [ ! -f "$SQL_FILE" ]; then
  echo "[missing] file: $SQL_FILE"
  errors=1
fi

if [ "$errors" -ne 0 ]; then
  echo ""
  echo "Compat check: FAILED (missing prerequisites)"
  exit 1
fi

mkdir -p "$ARTIFACT_DIR"

# ─── Build psql connection string ─────────────────────────────────────────────
# Supabase hosted project DB connection:
#   host: db.<project-ref>.supabase.co
#   port: 5432
#   user: postgres
#   dbname: postgres
if [ -z "$DB_HOST" ]; then
  DB_HOST="db.${PROJECT_REF}.supabase.co"
fi
if [ -z "$DB_PORT" ]; then
  DB_PORT="5432"
fi
if [ -z "$DB_USER" ]; then
  DB_USER="postgres"
  case "$DB_HOST" in
    *pooler.supabase.com)
      DB_USER="postgres.${PROJECT_REF}"
      ;;
  esac
fi

echo ""
echo "Running schema compatibility checks against ${DB_HOST}:${DB_PORT} as ${DB_USER}..."

# ─── Execute SQL and capture results ─────────────────────────────────────────
QUERY_RESULT="$(PGPASSWORD="$DB_PASSWORD" psql \
  --host="$DB_HOST" \
  --port="$DB_PORT" \
  --username="$DB_USER" \
  --dbname=postgres \
  --no-psqlrc \
  --tuples-only \
  --no-align \
  --field-separator='|' \
  --file="$SQL_FILE" 2>&1)" || {
  echo "[error] psql execution failed:"
  echo "$QUERY_RESULT"
  echo ""
  echo "Compat check: FAILED (psql error)"
  exit 1
}

# Save to artifact
{
  echo "# Schema Compat Check — $TARGET — $TIMESTAMP"
  echo ""
  echo "check_name|passed"
  echo "$QUERY_RESULT"
} > "$LOG_FILE"

# ─── Parse results ────────────────────────────────────────────────────────────
FAILED_CHECKS=()
while IFS='|' read -r check_name passed _rest; do
  check_name="$(printf '%s' "$check_name" | tr -d ' ')"
  passed="$(printf '%s' "$passed" | tr -d ' ')"
  if [ -z "$check_name" ]; then
    continue
  fi
  if [ "$passed" = "t" ] || [ "$passed" = "true" ]; then
    echo "[pass] $check_name"
  else
    echo "[fail] $check_name"
    FAILED_CHECKS+=("$check_name")
  fi
done <<< "$QUERY_RESULT"

# ─── Report ───────────────────────────────────────────────────────────────────
echo ""
if [ ${#FAILED_CHECKS[@]} -eq 0 ]; then
  echo "Compat check: PASSED"
  echo "Log: $LOG_FILE"
  exit 0
else
  echo "${#FAILED_CHECKS[@]} check(s) FAILED:"
  for c in "${FAILED_CHECKS[@]}"; do
    echo "  - $c"
  done
  echo ""
  echo "The app may behave incorrectly or fail on $TARGET."
  echo "Apply pending migrations before deploying."
  echo ""
  echo "Compat check: FAILED"
  echo "Log: $LOG_FILE"
  exit 1
fi
