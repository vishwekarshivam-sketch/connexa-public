# Task 14 — Legacy Key / Signing-Key Transitions
**Date:** 2026-03-01

## Current Auth Configuration (from supabase/config.toml)

| Setting | Value | Notes |
|---|---|---|
| `jwt_expiry` | 3600s (1 hour) | Good. Short-lived tokens limit exposure window. |
| `enable_refresh_token_rotation` | `true` | Good. Old refresh tokens invalidated on use. |
| `refresh_token_reuse_interval` | 10s | Good. Allows minor clock skew without security gap. |
| `enable_anonymous_sign_ins` | `false` | Good. No anonymous sessions to worry about. |
| `enable_manual_linking` | `false` | Good. No account linking attack surface. |
| `otp_expiry` | 3600s | Acceptable. OTPs valid for 1 hour. Consider reducing to 600s (10 min). |

---

## JWT Signing Key Rotation

Supabase uses an HMAC-SHA256 JWT signing secret (managed internally). This key signs all access tokens and refresh tokens.

**When to rotate:**
- Suspected leak of the DB or Supabase project secret
- Security incident response
- Compliance requirement

**Effect of rotation:** All existing JWT access tokens and refresh tokens are immediately invalidated. Every active user session expires. Users must re-login.

**Procedure:**
1. Schedule a low-traffic window (e.g., 3–6 AM IST weekday).
2. Notify the team in advance (Slack/email).
3. Go to Supabase Dashboard → Project → Settings → API → JWT Settings.
4. Click "Generate new JWT secret".
5. Confirm the warning: all active sessions will be invalidated.
6. The new secret takes effect immediately.
7. Vercel env update: `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` do NOT change — these are API keys, not the JWT signing secret. They remain valid.
8. Run:
   ```bash
   npm run release:poolb:staging:verify   # staging first
   npm run release:poolb:prod:verify      # then production
   ```
9. Monitor Vercel logs for `auth_failed` events — expect a spike immediately after rotation as cached sessions expire, followed by a return to baseline within 30 minutes.

---

## Disabling Legacy API Keys

**Check:** Supabase no longer issues "legacy API keys" (they replaced these with project-scoped keys in 2023). If your project was created before 2023, legacy keys may still exist.

1. Go to Supabase Dashboard → Project → Settings → API.
2. Check for any "Legacy" section or keys labeled with old dates.
3. If present: copy the key value, search your codebase for it:
   ```bash
   grep -r "eyJ" src/ .env* supabase/ --include="*.ts" --include="*.env*" | grep -v node_modules
   ```
4. If found in code, remove it and use the current anon/service role key.
5. Delete the legacy key from the dashboard.

---

## OTP Hardening (Recommended)

Current `otp_expiry = 3600` (1 hour) is the Supabase default. For a university app where users are expected to log in interactively, 10 minutes is safer.

**To change** (requires supabase project config update, not a migration):
1. Update `supabase/config.toml`:
   ```toml
   [auth.email]
   otp_expiry = 600   # 10 minutes
   ```
2. Apply: `supabase db push --linked` (or via Supabase dashboard → Auth Settings → OTP Expiry).
3. Test: request an OTP, wait 11 minutes, verify it is rejected.

This is a **governance decision** — record your choice in Task 16.

---

## Grace Window for Active Sessions

When rotating the JWT signing key, sessions in flight (users mid-request) will receive 401 on the NEXT request after rotation, even if their token was issued seconds before.

Mitigation:
- The Next.js Supabase SSR client auto-retries token refresh on 401.
- Users with valid refresh tokens will get a new access token seamlessly (1 retry cycle).
- Users without a valid refresh token (rare with 1-week refresh token lifetime) must re-login.

No code changes needed — the Supabase client handles this automatically.

---

## Sign-off Checklist

```
[ ] JWT signing key rotation decision made (rotate now / skip / schedule)
[ ] If rotated: staging smoke passed post-rotation
[ ] If rotated: production smoke passed post-rotation
[ ] If rotated: auth_failed log spike subsided within 30 min
[ ] Legacy keys checked — none found (or removed if found)
[ ] OTP expiry decision made: keep 3600s / reduce to 600s (see Task 16)
[ ] Task 14 complete
```
