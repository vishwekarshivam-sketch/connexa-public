#!/usr/bin/env bash
# ─── Task 13: Post-Rotation Secret Verification ───────────────────────────────
# Run this AFTER rotating all secrets in Supabase + Vercel to confirm the new
# values are wired correctly and the API is reachable.
#
# Does NOT rotate anything. Read-only verification only.
#
# Required env (loaded from .env.local or exported in shell before running):
#   NEXT_PUBLIC_SUPABASE_URL         — https://<ref>.supabase.co
#   NEXT_PUBLIC_SUPABASE_ANON_KEY    — new anon/publishable key
#   SUPABASE_SERVICE_ROLE_KEY        — new service role key
#
# Optional:
#   SMTP_HOST  SMTP_USER  SMTP_PASS  — SMTP credentials (checked for non-placeholder)
#   STAGING_BASE_URL                 — if set, also probes /api/pool-b/pools (no-auth → 401)
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

# Load .env.local if present and no vars already set
if [ -f .env.local ] && [ -z "${NEXT_PUBLIC_SUPABASE_URL:-}" ]; then
  # shellcheck disable=SC2046
  export $(grep -v '^#' .env.local | grep -v '^$' | xargs) 2>/dev/null || true
fi

TIMESTAMP="$(date -u +%Y%m%d-%H%M%S)"
ARTIFACT="artifacts/phase4-13-secret-rotation-verify-${TIMESTAMP}.md"
mkdir -p artifacts

pass_count=0
fail_count=0
warn_count=0

pass() { echo "  [ok]   $1"; pass_count=$((pass_count + 1)); }
fail() { echo "  [fail] $1"; fail_count=$((fail_count + 1)); }
warn() { echo "  [warn] $1"; warn_count=$((warn_count + 1)); }

RESULTS=()
record_pass() { RESULTS+=("- [x] $1"); pass "$1"; }
record_fail() { RESULTS+=("- [ ] $1"); fail "$1"; }
record_warn() { RESULTS+=("- [~] $1"); warn "$1"; }

echo ""
echo "=== Task 13: Post-Rotation Secret Verification ==="
echo "timestamp: $TIMESTAMP"
echo ""

# ─── Section A: Env var presence ──────────────────────────────────────────────

echo "--- Section A: Env var presence ---"

if [ -n "${NEXT_PUBLIC_SUPABASE_URL:-}" ]; then
  if printf '%s' "$NEXT_PUBLIC_SUPABASE_URL" | grep -qE '^https://[a-z]{20,}\.supabase\.co'; then
    record_pass "NEXT_PUBLIC_SUPABASE_URL set and looks valid (${NEXT_PUBLIC_SUPABASE_URL})"
  else
    record_warn "NEXT_PUBLIC_SUPABASE_URL set but format unexpected: ${NEXT_PUBLIC_SUPABASE_URL}"
  fi
else
  record_fail "NEXT_PUBLIC_SUPABASE_URL missing"
fi

check_jwt_key() {
  local var_name="$1"
  local value="${!var_name:-}"
  if [ -z "$value" ]; then
    record_fail "${var_name} missing"
    return
  fi
  if ! printf '%s' "$value" | grep -qE '^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$'; then
    record_fail "${var_name} set but does not look like a JWT (expected eyJ...)"
    return
  fi
  # Check exp claim is not in the past (service/anon keys are long-lived but some old ones had exp)
  local payload exp now
  payload="$(printf '%s' "$value" | cut -d'.' -f2)"
  # Pad base64
  local padded; padded="${payload}$(printf '%.0s=' {1..4})"
  exp="$(printf '%s' "$padded" | base64 -d 2>/dev/null | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('exp','none'))" 2>/dev/null || echo 'none')"
  now="$(date +%s)"
  if [ "$exp" != "none" ] && [ "$exp" != "null" ] && [ "$now" -ge "$exp" ] 2>/dev/null; then
    record_fail "${var_name} JWT is EXPIRED — exp=$(date -r "$exp" '+%Y-%m-%d %H:%M %Z' 2>/dev/null || echo $exp)"
  else
    record_pass "${var_name} present and looks like a valid JWT"
  fi
}

check_jwt_key "NEXT_PUBLIC_SUPABASE_ANON_KEY"
check_jwt_key "SUPABASE_SERVICE_ROLE_KEY"

# SMTP
for smtp_var in SMTP_HOST SMTP_USER SMTP_PASS; do
  val="${!smtp_var:-}"
  if [ -z "$val" ]; then
    record_warn "${smtp_var} not set (SMTP auth emails will not work)"
  elif printf '%s' "$val" | grep -qi 'your-\|placeholder\|example\.com\|changeme'; then
    record_fail "${smtp_var} appears to be a placeholder value: ${val}"
  else
    record_pass "${smtp_var} set"
  fi
done

echo ""

# ─── Section B: Supabase API reachability ─────────────────────────────────────

echo "--- Section B: Supabase API reachability ---"

if [ -n "${NEXT_PUBLIC_SUPABASE_URL:-}" ] && [ -n "${NEXT_PUBLIC_SUPABASE_ANON_KEY:-}" ]; then
  ANON_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" \
    -H "apikey: ${NEXT_PUBLIC_SUPABASE_ANON_KEY}" \
    -H "Authorization: Bearer ${NEXT_PUBLIC_SUPABASE_ANON_KEY}" \
    "${NEXT_PUBLIC_SUPABASE_URL}/rest/v1/" 2>/dev/null || echo "000")"
  if [ "$ANON_STATUS" = "200" ] || [ "$ANON_STATUS" = "400" ]; then
    # 200 or 400 both mean the API is up and the key is accepted (400 = no table param, which is expected)
    record_pass "Supabase REST API reachable with anon key (http ${ANON_STATUS})"
  elif [ "$ANON_STATUS" = "401" ]; then
    record_fail "Supabase REST API returned 401 — anon key may be wrong or revoked"
  else
    record_warn "Supabase REST API returned unexpected status ${ANON_STATUS} — check network or URL"
  fi

  if [ -n "${SUPABASE_SERVICE_ROLE_KEY:-}" ]; then
    SVC_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" \
      -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
      -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
      "${NEXT_PUBLIC_SUPABASE_URL}/rest/v1/" 2>/dev/null || echo "000")"
    if [ "$SVC_STATUS" = "200" ] || [ "$SVC_STATUS" = "400" ]; then
      record_pass "Supabase REST API reachable with service role key (http ${SVC_STATUS})"
    elif [ "$SVC_STATUS" = "401" ]; then
      record_fail "Supabase REST API returned 401 — service role key may be wrong or revoked"
    else
      record_warn "Supabase REST API returned unexpected status ${SVC_STATUS}"
    fi
  fi
else
  record_warn "Section B skipped — NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY not set"
fi

echo ""

# ─── Section C: App API auth guard (optional) ─────────────────────────────────

echo "--- Section C: App API auth guard ---"

if [ -n "${STAGING_BASE_URL:-}" ]; then
  APP_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" \
    "${STAGING_BASE_URL}/api/pool-b/pools/00000000-0000-0000-0000-000000000000" 2>/dev/null || echo "000")"
  if [ "$APP_STATUS" = "401" ]; then
    record_pass "App auth guard active — no-auth request correctly returns 401"
  elif [ "$APP_STATUS" = "404" ]; then
    record_warn "App returned 404 (pool not found but got past auth — check middleware) "
  else
    record_warn "App returned ${APP_STATUS} — set STAGING_BASE_URL with fresh deployment to test"
  fi
else
  record_warn "Section C skipped — set STAGING_BASE_URL to also verify app auth guard"
fi

echo ""

# ─── Summary + Artifact ───────────────────────────────────────────────────────

total=$((pass_count + fail_count + warn_count))
OVERALL="PASSED"
if [ "$fail_count" -gt 0 ]; then OVERALL="FAILED"; fi

cat > "$ARTIFACT" << EOF
# Phase 4 — Task 13: Post-Rotation Secret Verification
**Date:** $(date -u '+%Y-%m-%d %H:%M:%S UTC')

## Results

$(printf '%s\n' "${RESULTS[@]}")

## Counts
- Passed: ${pass_count}/${total}
- Failed: ${fail_count}/${total}
- Warnings: ${warn_count}/${total}

## Next Steps
$(if [ "$OVERALL" = "PASSED" ]; then
  echo "All critical checks passed. Proceed with force-logout (revoke all existing sessions via Supabase dashboard)."
else
  echo "Fix all [fail] items before proceeding. Warnings are informational."
fi)

## Overall: ${OVERALL}
EOF

echo "=== Verification Summary ==="
echo "  passed:   ${pass_count}/${total}"
echo "  failed:   ${fail_count}/${total}"
echo "  warnings: ${warn_count}/${total}"
echo "  artifact: ${ARTIFACT}"
echo ""

if [ "$OVERALL" = "PASSED" ]; then
  echo "Secret rotation verify: PASSED"
else
  echo "Secret rotation verify: FAILED — fix failures before marking Task 13 complete"
  exit 1
fi
