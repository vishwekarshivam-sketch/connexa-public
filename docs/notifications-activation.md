# Notifications Activation Runbook

## Scope
This runbook activates the existing first-wave notifications system:
- `N-01` Match Drop
- `N-02` Pool B Instant Match
- `N-03` New Message batching

Provider delivery is still stubbed:
- push uses `ADAPTER_STUB`
- email uses `SMTP_STUB`

## 1. Required environment
Application `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
APP_BASE_URL=http://127.0.0.1:3000
NOTIFICATION_DISPATCH_SECRET=...
```

Supabase edge-function env:

```bash
APP_BASE_URL=http://127.0.0.1:3000
NOTIFICATION_DISPATCH_SECRET=...
```

## 2. Apply the notification migration
Local Supabase:

```bash
supabase db reset
```

Remote Supabase:

```bash
supabase db push
```

The migration to verify is:

```text
supabase/migrations/20260302100000_create_notifications_foundation.sql
```

## 3. Check the schema and triggers
Run:

```bash
node scripts/notifications-preflight.mjs
```

Then use the SQL in:

```text
scripts/notifications-verification.sql
```

to verify:
- notification tables exist
- queue triggers exist
- queue rows are created for new matches/messages

## 4. Start the app and test dispatch
Run the app:

```bash
npm run dev
```

Then invoke the internal dispatch route:

```bash
curl -X POST http://127.0.0.1:3000/api/internal/notifications/dispatch \
  -H "Authorization: Bearer $NOTIFICATION_DISPATCH_SECRET"
```

Expected:
- `notification_event_queue` rows move to `processed`
- `notifications` push/email rows move to `sent`, `suppressed`, or `failed`
- `notification_delivery_attempts` gets audit rows

## 5. Verify end-to-end
Match Drop:
- run `run_due_match_drops()`
- check in-app, push, and email rows

Pool B Instant Match:
- create a mutual Pool B match
- check in-app and push rows

New Message:
- send multiple messages in one thread inside 5 minutes
- confirm one queued push batch
- open `/chat/[matchId]`
- confirm queued push becomes `suppressed`

## 6. Remaining intentional limitations
- real SMTP delivery is not wired yet
- real push provider delivery is not wired yet
- scheduled dispatch exists as an edge-function entrypoint, but cron registration still depends on your actual Supabase environment
