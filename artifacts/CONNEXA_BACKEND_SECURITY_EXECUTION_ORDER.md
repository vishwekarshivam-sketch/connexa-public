# Connexa Backend + Database + Security TODO (Least User Intervention -> Most)

Purpose:
- Backend/database/security-only checklist for all Connexa.
- Ordered by execution autonomy:
  - Phase 1: AI can do mostly alone.
  - Phase 2: AI-led with small approvals.
  - Phase 3: Shared execution.
  - Phase 4: User/platform-owner actions required.

---

## Phase 1 - AI-Mostly (Run First)

### 1) Route/AuthZ Code Audit + Fixes
- [ ] Audit every `src/app/api/**/route.ts` for:
  - auth check present
  - membership/ownership guard present
  - anchor/admin-only actions locked
- [ ] Refactor duplicated auth checks into shared helpers.
- [ ] Ensure all forbidden paths return `401/403` (not generic `500`).
- [ ] Add per-route negative tests for unauthorized and forbidden calls.

### 2) Input Validation Hardening
- [ ] Add strict server-side payload validation for all write endpoints.
- [ ] Enforce max lengths and enum allowlists for all user-controlled fields.
- [ ] Validate URL fields (`resource` signals) before DB write.
- [ ] Add safe error mapping (no raw SQL/internal stack leakage in responses).

### 3) Chat/Data Consistency Guards
- [ ] Add idempotency/dedupe guard for optimistic retry paths.
- [ ] Verify immutable-column triggers match app schema changes.
- [ ] Add anti-spam throttle for message writes/retries.
- [ ] Add tests for duplicate realtime events and retry races.

### 4) RLS Coverage Verification (Code + SQL Assertions)
- [ ] Generate table inventory and mark RLS enabled/disabled.
- [ ] Confirm no user-data table is exposed without RLS.
- [ ] Add policy-check SQL test scripts for:
  - member vs non-member access
  - anchor-only operations
  - aggregate-only stats visibility
- [ ] Document policy map by table.

### 5) Migration Safety Automation
- [ ] Add migration drift check script (`local vs remote`).
- [ ] Add CI guard that blocks deploy on pending critical migrations.
- [ ] Add migration compatibility check (app expects columns/constraints present).
- [ ] Add rollback notes template for each migration batch.

### 6) Logging + Alerting Instrumentation (Code Level)
- [ ] Add correlation ID on API error logs.
- [ ] Normalize security events (`auth_failed`, `forbidden`, `rate_limited`, `policy_denied`).
- [ ] Add redaction guard for tokens/secrets in logs.
- [ ] Emit structured logs for boss/session critical actions.

---

## Phase 2 - AI-Led, Low User Intervention

### 7) Release Smoke/Preflight Reliability
- [ ] Keep preflight scoped by intent (`smoke`, `db`, `full`).
- [ ] Keep smoke scripts deterministic with explicit pass/fail criteria.
- [ ] Add auth-failure hints and feature-flag hints to smoke outputs.
- [ ] Add artifact generation for each smoke run with timestamped logs.

### 8) Security Regression Test Matrix
- [ ] Build backend regression matrix:
  - auth
  - RLS
  - state transitions
  - replay/idempotency
- [ ] Automate nightly/staged run of the matrix.
- [ ] Store test results in `artifacts/` with summarized failures.

### 9) Feature Flag Safety
- [ ] Validate deterministic rollout bucket behavior.
- [ ] Validate allowlist override behavior and cleanup path.
- [ ] Add tests for flag combinations to prevent lockout.
- [ ] Add runbook for canary -> ramp -> full release transitions.

---

## Phase 3 - Shared Execution (AI + User)

### 10) Staging DB Security Validation
- [ ] Apply all pending security/schema migrations in staging.
- [ ] Verify constraints/indexes/triggers exist and active.
- [ ] Run RLS behavior checks with real member/non-member identities.
- [ ] Sign off staging DB gate.

### 11) Staging Runtime Verification
- [ ] Run API smoke with fresh user JWT.
- [ ] Validate critical endpoints under real auth context.
- [ ] Validate expected failures are correct (`403/409/400` cases).
- [ ] Produce staging verification artifact.

### 12) Production Runtime Verification
- [ ] Run condensed production smoke after deployment.
- [ ] Compare error rates before/after deployment.
- [ ] Confirm no sustained `401/403/5xx` regression.
- [ ] Produce production verification artifact.

---

## Phase 4 - User/Owner Required (Most Intervention)

### 13) Secret Rotation + Access Hygiene
- [ ] Rotate/revoke leaked tokens:
  - Supabase PAT
  - service role key
  - publishable key (if exposed in compromised context)
  - DB password
  - JWT signing keys
- [ ] Update Vercel envs for `production` and `preview`.
- [ ] Redeploy and force fresh login where needed.

### 14) Legacy Key/Signing-Key Transitions
- [ ] Disable legacy JWT-based API keys (if still enabled).
- [ ] Complete signing key rotation and revoke old key after grace window.
- [ ] Confirm OTP/login and token verification continue to work.

### 15) Monitoring Ownership + Incident Readiness
- [ ] Configure alert destinations (Pager/Email/Slack) with owners.
- [ ] Confirm on-call escalation path for auth/db incidents.
- [ ] Run one incident drill (token leak or policy misconfig simulation).

### 16) Governance/Compliance Decisions
- [ ] Approve data retention and deletion policy.
- [ ] Approve account deletion semantics (hard delete vs anonymization).
- [ ] Approve privacy flag enforcement policy across discovery/surfaces.

---

## Final Exit Criteria
- [ ] No open critical/high backend or security findings.
- [ ] RLS verified for all user-data tables.
- [ ] Staging + production smoke green.
- [ ] All rotated secrets confirmed active; old credentials revoked.
- [ ] Security/runbook artifacts updated and committed.

---

## Suggested Execution Rule
1. Finish each task fully (code + verification artifact) before moving on.
2. Do not start Phase N+1 while blockers remain in Phase N.
3. Every completed item must have evidence (test output or artifact path).
