# Task 13 — Secret Rotation + Access Hygiene
**Date:** 2026-03-01

## Secrets Inventory

| Secret | Where set | Risk if leaked | Rotation frequency |
|---|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel env (server-only) | Critical — bypasses RLS | On suspected leak |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel env + client bundle | Medium — exposed to browser by design; constrained by RLS | On suspected leak |
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel env + client bundle | Low — public project URL | Never (stable) |
| `SUPABASE_ACCESS_TOKEN` | Local shell / CI only | High — full Supabase management API access | Every 90 days or on leak |
| DB Password (`STAGING_DB_PASSWORD`, `PROD_DB_PASSWORD`) | Local shell / CI only | Critical — direct DB access | Every 90 days or on leak |
| JWT Signing Key | Supabase managed | Critical — forges user sessions | On suspected leak only |
| `SMTP_PASS` | Vercel env + supabase/.env | Medium — email sending abuse | On suspected leak |
| `OPENAI_API_KEY` | Vercel env (if used) | Medium — API billing abuse | On suspected leak |

---

## Rotation Procedures

### A. Supabase Service Role Key

**Effect of rotation:** All server-side API calls using the old key immediately fail. Next.js API routes will return 401/500 until the new key is deployed.

1. Go to [Supabase Dashboard](https://supabase.com/dashboard) → Project → Settings → API.
2. Click "Reveal" on the `service_role` key to confirm current value.
3. Click "Generate new key" (or use the key rotation button if available for your plan).
4. Copy the new key.
5. Update in Vercel:
   - Production: `SUPABASE_SERVICE_ROLE_KEY=<new-key>`
   - Preview: same
6. Trigger a Vercel redeploy (or it auto-deploys on env change for Production).
7. Verify: `npm run verify:secrets` — check service role API returns 200/400 (not 401).
8. Revoke old key from Supabase dashboard once new deployment is confirmed healthy.

**Rollback:** Re-add the old key to Vercel and redeploy. Only possible within Supabase's revocation grace window (check your plan).

---

### B. Supabase Anon Key (Publishable Key)

**Effect of rotation:** Client-side Supabase SDK calls break. Users will see auth errors until new key is deployed.

1. Same flow as Service Role Key above — both keys are in the same API settings page.
2. Update Vercel:
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY=<new-key>`
3. Redeploy.
4. Verify: `npm run verify:secrets` — check anon key API returns 200/400.
5. Confirm login and OTP flow work end-to-end in staging before production.

---

### C. DB Password

**Effect of rotation:** Direct psql connections and Supabase CLI commands (drift check, schema compat) fail until env vars are updated.

1. Go to Supabase Dashboard → Project → Settings → Database → Reset Database Password.
2. Copy the new password.
3. Update locally:
   ```bash
   # .env.local or shell export
   export STAGING_DB_PASSWORD=<new-password>
   export PROD_DB_PASSWORD=<new-password>
   ```
4. Update in CI/CD (GitHub Actions secrets or Vercel env).
5. Verify: `npm run migration:compat` — confirm schema compat check connects successfully.

---

### D. Supabase Personal Access Token (PAT)

**Effect:** Supabase CLI commands (migration list, db push) fail.

1. Go to [Supabase Account](https://supabase.com/dashboard/account/tokens) → Access Tokens.
2. Delete the old token.
3. Create a new token with description "connexa-ci-YYYY-MM".
4. Update locally and in CI:
   ```bash
   export SUPABASE_ACCESS_TOKEN=<new-token>
   ```
5. Verify: `supabase projects list` (should show your projects).

---

### E. SMTP Credentials

1. Rotate in your SMTP provider (Gmail App Password, SendGrid, Resend, etc.).
2. Update in Vercel: `SMTP_PASS=<new-password>`.
3. Update in `supabase/.env` for local dev.
4. Redeploy.
5. Send a test OTP email in staging to confirm delivery.

---

### F. Force Re-Login (Session Invalidation)

After rotating the JWT signing key OR service role key, force all active users to re-authenticate:

1. Supabase Dashboard → Authentication → Users → "Invalidate all sessions" (if available on your plan).
2. Alternatively, run via service role:
   ```sql
   -- Revoke all refresh tokens (forces re-login on next token refresh)
   UPDATE auth.refresh_tokens SET revoked = true WHERE revoked = false;
   ```
3. Notify users if in a user-facing rollout: "Your session has been refreshed for security. Please log in again."

---

## Post-Rotation Verification

```bash
# Set new secrets in shell first, then run:
npm run verify:secrets
```

Also run the full staging smoke:
```bash
npm run release:poolb:staging:verify
```

---

## Sign-off Checklist

```
[ ] Service role key rotated in Supabase + Vercel updated + deployment healthy
[ ] Anon key rotated if needed + Vercel updated
[ ] DB password rotated + local env + CI updated
[ ] PAT rotated + CI updated
[ ] SMTP credentials verified (test OTP received)
[ ] Old sessions invalidated (force re-login)
[ ] verify:secrets script: PASSED
[ ] Staging smoke: PASSED
[ ] Task 13 sign-off artifact generated: artifacts/phase4-13-secret-rotation-verify-*.md
```
