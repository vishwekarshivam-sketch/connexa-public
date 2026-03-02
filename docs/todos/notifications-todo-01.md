# Notifications TODO 01 (Spec to Implementation)

## Brief Update (2026-03-02)
- Notification behavior is defined in `CONNEXA (CLASSFIED) BLUEPRINTS/connexa-notifications.html`.
- Repo currently has placeholder notification UI and SMTP config, but no end-to-end notification pipeline.

## TODO
- [ ] Create notification data model + user preference storage.
  - Directory: `supabase/migrations/`
  - Files to change: new migration for `notifications`, `notification_preferences`, and `notification_delivery_log` tables
  - Done when: app can persist notification records, per-channel preferences, read state, and delivery attempts without relying on local toast-only UI.

- [ ] Implement N-01 Match Drop notification generation on top of existing weekend drop jobs.
  - Directory: `supabase/migrations/` and `supabase/functions/`
  - Files to change: `supabase/migrations/20260220183000_weekend_match_drop_and_pools.sql`, `supabase/migrations/20260220190500_schedule_weekend_drop_jobs.sql`, new edge function for match-drop fanout
  - Done when: a successful `run_due_match_drops()` execution creates one batched notification per affected user and records delivery intent.

- [ ] Add in-app notification feed API + real dropdown integration.
  - Directory: `src/components/notifications/` and `src/app/api/`
  - Files to change: `src/components/notifications/NotificationDropdown.tsx`, `src/components/SideNav.tsx`, new route handler for notification list/read actions
  - Done when: dropdown reads from persisted notifications, unread counts update correctly, and users can mark items read.

- [ ] Add notification dispatch service with quiet-hours + dedupe rules.
  - Directory: `supabase/functions/` and `src/lib/`
  - Files to change: new shared notification dispatcher module/function, new quiet-hours/dedupe helpers
  - Done when: push/email jobs enforce 11 PM-8 AM IST quiet hours, per-event daily dedupe, and Match Drop exception logic from the spec.

- [ ] Wire email notifications using existing SMTP foundation.
  - Directory: `supabase/functions/` and `supabase/templates/`
  - Files to change: new notification email function/template files, optional `supabase/config.toml` comments if needed
  - Done when: email-capable events can render/send branded notification emails without affecting OTP auth mail flow.

- [ ] Add push notification token storage + provider integration stub.
  - Directory: `supabase/migrations/`, `src/app/api/`, and `supabase/functions/`
  - Files to change: new migration for device tokens, new API route to register/unregister tokens, provider adapter stub for FCM/APNs
  - Done when: mobile/web clients can register tokens and dispatcher can enqueue push-ready payloads even if provider rollout is phased.

- [ ] Add direct tests and operational verification for notification delivery.
  - Directory: `src/app/api/`, `src/test/`, and `scripts/`
  - Files to change: new tests for preference filtering/quiet-hours/dedupe, optional smoke script for notification pipeline
  - Done when: tests cover match-drop batching, preference opt-out, quiet-hours deferral, and duplicate suppression.
