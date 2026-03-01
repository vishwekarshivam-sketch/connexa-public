#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

if [ -z "${SUPABASE_ACCESS_TOKEN:-}" ] || [ -z "${STAGING_PROJECT_REF:-}" ] || [ -z "${STAGING_DB_PASSWORD:-}" ]; then
  echo "Missing one of: SUPABASE_ACCESS_TOKEN, STAGING_PROJECT_REF, STAGING_DB_PASSWORD"
  exit 1
fi

echo "Linking to staging project: $STAGING_PROJECT_REF"
supabase link --project-ref "$STAGING_PROJECT_REF"

echo "Applying migrations to staging (linked project)"
SUPABASE_DB_PASSWORD="$STAGING_DB_PASSWORD" supabase db push --linked

echo "Generating remote migration status"
supabase migration list > artifacts/pool-b-staging-migration-list.txt

echo "Staging DB activation completed."
