# Phase 4 — User/Owner Required: Execution Guide
**Date:** 2026-03-01

Phase 4 requires your direct action. Every item involves credentials, external dashboards, or binding policy decisions that cannot be automated. The scripts and runbooks below make each step as mechanical as possible.

---

## Task 13 — Secret Rotation + Access Hygiene

**Who:** Project owner + anyone with Supabase dashboard + Vercel access
**Runbook:** `artifacts/task13-secret-rotation-runbook.md`
**Verify script:** `npm run verify:secrets`

### What to do

1. Read the runbook — understand which secrets need rotation and what fails during rotation.
2. Pick a low-traffic window (3–6 AM IST).
3. Rotate in order: DB Password → Service Role Key → Anon Key → PAT → SMTP.
4. Update Vercel env vars for both Production and Preview environments.
5. Trigger redeploy.
6. Run: `npm run verify:secrets` — must return `PASSED`.
7. Run: `npm run release:poolb:staging:verify` — must return `PASSED`.
8. Invalidate all active sessions (see runbook Section F).

**Sign-off:** `artifacts/phase4-13-secret-rotation-verify-*.md` — Overall: PASSED

---

## Task 14 — Legacy Key / Signing-Key Transitions

**Who:** Project owner
**Runbook:** `artifacts/task14-signing-key-runbook.md`

### What to do

1. Check for legacy keys in Supabase Dashboard → API settings.
2. Make the JWT signing key rotation decision (rotate now / schedule / skip).
3. If rotating: run staging smoke before AND after. Monitor `auth_failed` logs for 30 min post-rotation.
4. Make the OTP expiry decision (record in Task 16).
5. Delete any legacy keys found.

**Sign-off:** Fill in the checklist at the bottom of the runbook.

---

## Task 15 — Monitoring Ownership + Incident Readiness

**Who:** Project owner + team
**Runbook:** `artifacts/task15-monitoring-runbook.md`

### What to do

1. Connect Vercel log drain → Axiom (or equivalent).
2. Create saved searches for security events (queries in runbook).
3. Configure alert thresholds.
4. Fill in on-call escalation path with real names and contacts.
5. Review all 4 incident playbooks with the team.
6. Run the incident drill (Section 4 of runbook) — takes ~20 min.
7. Write drill artifact: `artifacts/incident-drill-YYYYMMDD.md`.

**Sign-off:** `artifacts/task15-monitoring-runbook.md` — Sign-off checklist at bottom.

---

## Task 16 — Governance / Compliance Decisions

**Who:** Project owner (binding decisions)
**Document:** `artifacts/task16-governance-policies.md`

### What to do

1. Open `artifacts/task16-governance-policies.md`.
2. Fill in all 5 decision blocks (account deletion, retention, OTP expiry, discovery, age policy).
3. Sign each block with name + date.
4. Commit the filled-in document.
5. Open implementation tickets for each decision that requires engineering work.

**Sign-off:** Committed `task16-governance-policies.md` with all decisions filled in.

---

## Final Exit Criteria (Full Checklist)

```
Phase 1 ─────────────────────────────────────────────────────
[ ] 1.1 Route/AuthZ audit — complete
[ ] 1.2 Input validation hardening — complete
[ ] 1.3 Chat consistency guards — complete
[ ] 1.4 RLS coverage — departments RLS added, full policy map in artifacts/
[ ] 1.5 Migration safety — CI guard active on main branch
[ ] 1.6 Logging instrumentation — SEC events + correlationId in all Pool B routes

Phase 2 ─────────────────────────────────────────────────────
[ ] 2.7 Smoke reliability — 9-check smoke script, pass/fail tracking
[ ] 2.8 Security regression — 17-check matrix, auth + membership + role layers
[ ] 2.9 Feature flag safety — 20 unit tests passing; canary→ramp runbook complete

Phase 3 ─────────────────────────────────────────────────────
[ ] 3.10 Staging DB sign-off: artifacts/phase3-10-staging-db-signoff-*.md — PASSED
[ ] 3.11 Staging runtime sign-off: artifacts/phase3-11-staging-runtime-signoff-*.md — PASSED
[ ] 3.12 Production runtime sign-off: artifacts/phase3-12-production-runtime-signoff-*.md — PASSED
[ ] 3.12 Section C: Vercel runtime logs checked post-deploy — no regression

Phase 4 ─────────────────────────────────────────────────────
[ ] 4.13 Secret rotation complete — verify:secrets PASSED
[ ] 4.14 Legacy keys checked and removed / signing key rotation decision made
[ ] 4.15 Log drain connected, alerts configured, incident drill completed
[ ] 4.16 Governance decisions made and committed in task16-governance-policies.md

Final ───────────────────────────────────────────────────────
[ ] No open critical/high security findings
[ ] RLS verified for all user-data tables (artifacts/phase1-4-rls-coverage-*.md)
[ ] Staging + production smoke green
[ ] All rotated secrets confirmed active; old credentials revoked
[ ] Security runbook artifacts committed and up to date
```
