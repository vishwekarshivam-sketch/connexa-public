# Task 15 — Monitoring Ownership + Incident Readiness
**Date:** 2026-03-01

## Monitoring Stack

Connexa emits structured single-line JSON logs (from `src/lib/logger.ts`) to stdout/stderr, compatible with Vercel log drains. Connect a drain to route these to a log aggregator.

---

## Step 1: Connect a Vercel Log Drain

### Recommended options (free tier available)

| Service | Setup time | Notes |
|---|---|---|
| **Axiom** | 5 min | Best Vercel integration, free tier generous |
| **Datadog** | 15 min | Full APM, more complex setup |
| **Logtail (Better Stack)** | 5 min | Simple, affordable |

### Axiom setup (recommended)

1. Create account at axiom.co → New Dataset → name: `connexa-prod`
2. Settings → API Tokens → Create token with Ingest permission → copy token
3. Vercel Dashboard → Project → Settings → Log Drains → Add Drain:
   - Destination: `https://api.axiom.co/v1/datasets/connexa-prod/ingest`
   - Headers: `Authorization: Bearer <axiom-token>`, `Content-Type: application/json`
   - Environments: Production (and Preview if desired)
4. Test: trigger a Pool B API call, check Axiom for JSON log entries.

### Key queries to set up as saved searches

```
# All security events
event:auth_failed OR event:forbidden OR event:rate_limited OR event:policy_denied

# Boss critical actions
event:boss_summoned OR event:boss_defeated OR event:boss_archived

# Session critical actions
event:session_started OR event:session_closed

# All errors
level:error

# Error rate last 15 min
level:error | count() by bin(1m)
```

---

## Step 2: Alert Thresholds

Configure these alerts in your log drain provider:

| Alert | Condition | Severity | Response |
|---|---|---|---|
| Auth failed spike | `event:auth_failed` > 20/min | P1 | Investigate JWT rotation or attack |
| Forbidden spike | `event:forbidden` > 50/min | P2 | Check for scraping or misconfigured client |
| Error rate | `level:error` > 10/min | P1 | Check Vercel function logs for stack traces |
| 5xx sustained | HTTP 5xx > 1% for 5+ min | P0 | Immediate — rollback or hotfix |
| Session anomaly | `event:session_closed` with `close_reason:manual_close` > 100/min | P2 | Possible automated close abuse |

---

## Step 3: On-Call Escalation Path

Fill in before going to production:

```
Primary on-call:   [YOUR NAME] — [phone/signal/email]
Secondary on-call: [TEAMMATE]  — [phone/signal/email]
Supabase status:   https://status.supabase.com
Vercel status:     https://www.vercel-status.com
Incident channel:  #connexa-incidents (Slack/Discord)
```

---

## Incident Playbooks

### Playbook 1 — Token Leak / Auth Compromise

**Trigger:** Unexpected spike in `auth_failed` from new IPs, or service role key suspected leaked.

```
1. IMMEDIATE: Rotate service role key (Task 13, Section A)
2. IMMEDIATE: Invalidate all sessions (Task 13, Section F)
3. Check Vercel logs for requests using the old key (cid correlates events)
4. Run: npm run verify:secrets
5. Run: npm run release:poolb:staging:verify
6. Communicate to affected users if PII was at risk
7. Post-incident: document in artifacts/incident-YYYYMMDD.md
```

### Playbook 2 — RLS Misconfiguration

**Trigger:** User reports seeing another user's data, or `forbidden` events stop appearing where expected (guard bypassed).

```
1. IMMEDIATE: If a specific endpoint is confirmed, return 503 via Vercel maintenance mode
   OR deploy a hotfix that adds an explicit check
2. Run: npm run test:security-regression
3. Run: npm run migration:compat
4. Investigate: query supabase pg_policies for the affected table
5. If policy is missing: write a migration to restore it, push to staging, verify, push to production
6. Lift maintenance mode
7. Post-incident: document timeline + root cause
```

### Playbook 3 — DB Unavailable / Connection Pool Exhausted

**Trigger:** Sustained 500s from Pool B API routes, `level:error` with pg errors in logs.

```
1. Check Supabase status: https://status.supabase.com
2. If Supabase incident: wait, monitor, communicate to users
3. If our connection pool: check Vercel function concurrency limits
   - Vercel → Project → Settings → Functions → adjust max duration / concurrency
4. If specific query causing issues: check slow query logs in Supabase Dashboard → SQL Editor
5. Mitigation: add connection pool (Supabase Pooler) if not already enabled
   - supabase/config.toml: [db.pooler] enabled = true
```

### Playbook 4 — Boss/Session State Corruption

**Trigger:** Users report stuck sessions, boss in wrong state, or `session_closed` never appearing for sessions that should have closed.

```
1. Check structured logs for the pool/session: filter by cid from the user report
2. Query DB directly:
   SELECT id, status, close_reason, auto_close_at FROM pool_sessions
   WHERE pool_id = '<pool>' ORDER BY created_at DESC LIMIT 10;
3. If session stuck in 'active' past auto_close_at: manually close via service role API call
   (POST /api/pool-b/sessions/:id/action with {"action":"close","reason":"admin_correction"})
4. If boss in unexpected state: UPDATE pool_boss_challenges SET state='archived', closed_at=now() WHERE id='<id>'
5. Post-incident: add a scheduled job or cron to auto-close expired sessions if recurring
```

---

## Step 4: Incident Drill

Run before going to production:

### Drill: Simulate Token Leak Response

This drill is **non-destructive** — it uses a revoked/expired JWT and verifies your playbook works.

```bash
# 1. Get an expired JWT (or let one expire naturally) and set it:
export TEST_REVOKED_JWT=<expired-or-revoked-jwt>
export STAGING_BASE_URL=https://connexa-staging.vercel.app
export STAGING_POOL_ID=<pool-id>

# 2. Confirm auth guard rejects it:
curl -H "Authorization: Bearer $TEST_REVOKED_JWT" \
  "${STAGING_BASE_URL}/api/pool-b/pools/${STAGING_POOL_ID}" -w "\nHTTP: %{http_code}\n"
# Expected: 401

# 3. Check logs in Axiom for auth_failed event with cid

# 4. Practice: rotate a staging-only PAT and run npm run migration:drift
#    Confirm it fails, update env, confirm it passes — this is the rotation muscle memory

# 5. Document drill results in artifacts/incident-drill-YYYYMMDD.md
```

---

## Sign-off Checklist

```
[ ] Vercel log drain connected and receiving logs
[ ] Axiom/Datadog saved searches created for security events
[ ] Alert thresholds configured
[ ] On-call escalation path documented (with real names/contacts)
[ ] Incident playbooks reviewed by at least 2 team members
[ ] Incident drill completed — drill artifact in artifacts/
[ ] Task 15 complete
```
