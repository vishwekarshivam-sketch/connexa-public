# Feature Flag Runbook — Pool B V2
**Date:** 2026-03-01

## Environment Variables

| Var | Values | Effect |
|---|---|---|
| `NEXT_PUBLIC_POOL_B_V2_ENABLED` | `1` / `0` | **Global kill switch.** Off overrides everything — allowlist and rollout are ignored. |
| `POOL_B_V2_ALLOWLIST` | `uuid1,uuid2,...` | Comma-separated user IDs that bypass rollout. Always enabled as long as global flag is on. |
| `POOL_B_V2_ROLLOUT_PERCENT` | `0`–`100` | % of users enabled via deterministic djb2 hash bucket. Values outside range are clamped. Unset = backward compat (see below). |

### Backward compatibility (no rollout set)

If `POOL_B_V2_ROLLOUT_PERCENT` is **not set**:
- If `POOL_B_V2_ALLOWLIST` is empty → **everyone** with global flag on is enabled (legacy default).
- If `POOL_B_V2_ALLOWLIST` is non-empty → **only allowlisted users** are enabled. All others are blocked.

---

## Rollout Procedure

### Stage 1 — Internal canary (Allowlist only)

```bash
# Vercel staging / production
NEXT_PUBLIC_POOL_B_V2_ENABLED=1
POOL_B_V2_ALLOWLIST=<your-uuid>,<teammate-uuid>
# POOL_B_V2_ROLLOUT_PERCENT — leave unset (allowlist-only mode)
```

- Internal team tests all Pool B flows manually.
- Verify structured logs appear in Vercel log stream:
  - `session_started`, `boss_summoned`, `boss_defeated`, `auth_failed`, `forbidden`.
- Run: `npm run release:poolb:staging:smoke` and `npm run test:security-regression`.
- Escalation if anything fails: set `NEXT_PUBLIC_POOL_B_V2_ENABLED=0` immediately.

### Stage 2 — Controlled ramp (Rollout %)

```bash
NEXT_PUBLIC_POOL_B_V2_ENABLED=1
POOL_B_V2_ALLOWLIST=<your-uuid>,<teammate-uuid>   # keep internal users always-on
POOL_B_V2_ROLLOUT_PERCENT=10                       # start at 10%
```

- Monitor error rates in Vercel runtime logs for 24h after each ramp step.
- Ramp schedule: 10% → 25% → 50% → 75% → 100%, each step minimum 24h soak.
- At each step: redeploy Vercel with updated `POOL_B_V2_ROLLOUT_PERCENT` — no code change needed.

### Stage 3 — Full rollout

```bash
NEXT_PUBLIC_POOL_B_V2_ENABLED=1
POOL_B_V2_ROLLOUT_PERCENT=100
# POOL_B_V2_ALLOWLIST — can be left for team access (harmless)
```

### Stage 4 — Flag removal (post-stabilisation)

Once 100% rollout is stable for ≥ 1 week with zero regressions:
1. Remove all three env vars from Vercel (staging then production).
2. Remove `NEXT_PUBLIC_POOL_B_V2_ENABLED` checks from application code.
3. Delete `src/lib/feature-flags.ts` and all call sites.
4. Open cleanup ticket.

---

## Emergency Kill Switch

To immediately disable Pool B V2 for **all** users (including allowlisted):

```bash
# Vercel → Settings → Environment Variables
NEXT_PUBLIC_POOL_B_V2_ENABLED=0
# Then redeploy (or wait for Edge Config propagation if using Edge Config)
```

Effect: `isPoolBV2EnabledForUser()` returns `false` for everyone. All Pool B V2 API routes return `404 Pool B V2 is disabled`. Frontend falls back to the Pool A experience.

Reverting: set `NEXT_PUBLIC_POOL_B_V2_ENABLED=1` and redeploy.

---

## Monitoring Signals

After each ramp step, watch for:

| Signal | Threshold for rollback |
|---|---|
| `auth_failed` events (level: warn) | Rate > 5× pre-ramp baseline |
| `forbidden` events (level: warn) | Any unexpected spike (investigate first) |
| Vercel function error rate | > 1% over any 15-min window |
| HTTP 500 responses on `/api/pool-b/*` | Any non-zero rate sustained > 5 min |
| P99 latency on `/api/pool-b/pools/:id` | > 2× pre-ramp P99 |

Log query (Vercel log drain / Datadog):
```
{ level: "error", event: /^boss_|^session_/ }
{ level: "warn", event: "auth_failed" }
{ level: "warn", event: "forbidden" }
```

---

## Testing

```bash
# Unit test — feature flag logic (no network)
npm run test:feature-flags

# Integration — staging API smoke (requires staging env vars)
npm run release:poolb:staging:smoke

# Integration — security regression (requires staging env vars)
npm run test:security-regression
```

---

## Rollout Decision Matrix

| Condition | Action |
|---|---|
| 0 errors at 10% for 24h | Ramp to 25% |
| Any P0 error at any % | Kill switch → investigate → hotfix → restart Stage 1 |
| P1 error at < 25% | Hold at current %, fix, monitor 24h, then continue |
| P1 error at ≥ 25% | Roll back to previous %, fix, monitor 24h, then re-ramp |
| Stable at 100% for 7d | Schedule Stage 4 (flag removal) |
