#!/usr/bin/env bash
# ─── Migration Drift Check ────────────────────────────────────────────────────
# Compares local supabase/migrations/*.sql files against the remote applied
# migration list for the target Supabase project.
# Exits 0 if all local migrations are applied; exits 1 if any are pending.
#
# Usage:
#   ./scripts/migration-safety/01-drift-check.sh            # staging (default)
#   ./scripts/migration-safety/01-drift-check.sh staging
#   ./scripts/migration-safety/01-drift-check.sh production
#
# Required env:
#   SUPABASE_ACCESS_TOKEN   — Supabase personal access token
#   STAGING_PROJECT_REF     — project ref for staging target
#   PROD_PROJECT_REF        — project ref for production target
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

TARGET="${1:-staging}"
TIMESTAMP="$(date -u +%Y%m%d-%H%M%S)"
ARTIFACT_DIR="artifacts"
LOG_FILE="$ARTIFACT_DIR/migration-drift-$TARGET-$TIMESTAMP.log"

echo "Migration Drift Check"
echo "====================="
echo "target:    $TARGET"
echo "timestamp: $TIMESTAMP"
echo ""

# ─── Resolve project ref ──────────────────────────────────────────────────────
case "$TARGET" in
  staging)
    PROJECT_REF="${STAGING_PROJECT_REF:-}"
    ;;
  production)
    PROJECT_REF="${PROD_PROJECT_REF:-}"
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

if [ "$errors" -ne 0 ]; then
  echo ""
  echo "Drift check: FAILED (missing prerequisites)"
  exit 1
fi

mkdir -p "$ARTIFACT_DIR"

# ─── Collect local migration versions ────────────────────────────────────────
LOCAL_VERSIONS=()
if command -v mapfile >/dev/null 2>&1; then
  mapfile -t LOCAL_VERSIONS < <(
    find supabase/migrations -maxdepth 1 -name "*.sql" \
      | xargs -I{} basename {} \
      | grep -oE '^[0-9]{14}' \
      | sort
  )
else
  while IFS= read -r line; do
    [ -n "$line" ] && LOCAL_VERSIONS+=("$line")
  done < <(
    find supabase/migrations -maxdepth 1 -name "*.sql" \
      | xargs -I{} basename {} \
      | grep -oE '^[0-9]{14}' \
      | sort
  )
fi

LOCAL_COUNT=${#LOCAL_VERSIONS[@]}
echo ""
echo "Local migration files: $LOCAL_COUNT"
for v in "${LOCAL_VERSIONS[@]}"; do
  echo "  $v"
done

# ─── Fetch remote migration list ─────────────────────────────────────────────
echo ""
echo "Fetching remote migration list..."

RAW_OUTPUT="$(SUPABASE_ACCESS_TOKEN="$SUPABASE_ACCESS_TOKEN" \
  supabase migration list --project-ref "$PROJECT_REF" 2>&1)" || {
  echo "[error] supabase migration list failed:"
  echo "$RAW_OUTPUT"
  exit 1
}

# Save full output to artifact
{
  echo "# Migration Drift Check — $TARGET — $TIMESTAMP"
  echo ""
  echo "$RAW_OUTPUT"
} > "$LOG_FILE"

# ─── Parse applied remote versions ───────────────────────────────────────────
# supabase migration list outputs a table with columns:
#   Version  |  Local  |  Remote  |  Created At
# A migration is applied remotely if its version appears with a non-empty
# Remote column. We collect all 14-digit timestamps that appear alongside
# a date (YYYY-MM-DD) on the same line — these are applied remotely.
REMOTE_APPLIED=()
if command -v mapfile >/dev/null 2>&1; then
  mapfile -t REMOTE_APPLIED < <(
    printf '%s' "$RAW_OUTPUT" \
      | grep -oE '[0-9]{14}.*[0-9]{4}-[0-9]{2}-[0-9]{2}' \
      | grep -oE '^[0-9]{14}' \
      | sort -u
  )
else
  while IFS= read -r line; do
    [ -n "$line" ] && REMOTE_APPLIED+=("$line")
  done < <(
    printf '%s' "$RAW_OUTPUT" \
      | grep -oE '[0-9]{14}.*[0-9]{4}-[0-9]{2}-[0-9]{2}' \
      | grep -oE '^[0-9]{14}' \
      | sort -u
  )
fi

echo ""
echo "Remote applied migrations: ${#REMOTE_APPLIED[@]}"

# ─── Compute pending (local but not applied remotely) ────────────────────────
PENDING=()
for v in "${LOCAL_VERSIONS[@]}"; do
  applied=0
  for r in "${REMOTE_APPLIED[@]}"; do
    if [ "$v" = "$r" ]; then
      applied=1
      break
    fi
  done
  if [ "$applied" -eq 0 ]; then
    PENDING+=("$v")
  fi
done

# ─── Report ───────────────────────────────────────────────────────────────────
echo ""
if [ ${#PENDING[@]} -eq 0 ]; then
  echo "[pass] All $LOCAL_COUNT local migrations are applied on $TARGET."
  echo ""
  echo "Drift check: PASSED"
  echo "Log: $LOG_FILE"
  exit 0
else
  echo "[fail] ${#PENDING[@]} migration(s) not applied on $TARGET:"
  for v in "${PENDING[@]}"; do
    fname="supabase/migrations/${v}_*.sql"
    # shellcheck disable=SC2086
    label="$(basename $fname 2>/dev/null | head -1 || echo "$v")"
    echo "       - $label"
  done
  echo ""
  echo "To apply:"
  echo "  SUPABASE_ACCESS_TOKEN=\$SUPABASE_ACCESS_TOKEN \\"
  echo "  SUPABASE_DB_PASSWORD=\$${TARGET^^}_DB_PASSWORD \\"
  echo "  supabase db push --project-ref $PROJECT_REF"
  echo ""
  echo "Drift check: FAILED"
  echo "Log: $LOG_FILE"
  exit 1
fi
