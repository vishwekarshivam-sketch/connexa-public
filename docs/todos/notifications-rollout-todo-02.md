# Notifications TODO 02 (Remaining Rollout)

## Brief Update (2026-03-02)
- The first-wave notification system is already built in repo.
- Remaining work is rollout and provider completion, not foundational schema/UI work.
- Source references:
  - `CONNEXA (CLASSFIED) BLUEPRINTS/connexa-notifications.html`
  - `docs/notifications-activation.md`

## Already Landed
- [x] Notification schema, queue, triggers, and delivery attempt logging.
- [x] Notification preferences and device token persistence.
- [x] In-app notification feed API and dropdown UI.
- [x] Quiet-hours and dedupe helpers.
- [x] Internal dispatch route and edge-function entrypoint.
- [x] Route and component test coverage for first-wave notification flows.

## Remaining TODO
- [ ] Wire real email delivery provider.
  - Directory: `src/lib/notifications/`, `supabase/functions/`, and `supabase/templates/`
  - Files to change: `src/lib/notifications/email-adapter.ts`, `supabase/functions/send-notifications/index.ts`, branded template files if needed
  - Done when: notification emails send through a real provider, return provider-specific success/failure codes, and do not interfere with auth OTP email flow.

- [ ] Wire real push delivery provider.
  - Directory: `src/lib/notifications/` and `supabase/functions/`
  - Files to change: `src/lib/notifications/push-adapter.ts`, any provider-specific helper/module added alongside it
  - Done when: registered device tokens receive real push requests, provider failures are classified as retryable/non-retryable, and audit rows reflect the provider response.

- [ ] Activate scheduled dispatch in the target Supabase environment.
  - Directory: `supabase/functions/`, `supabase/config.toml`, and `docs/`
  - Files to change: edge-function deploy config and activation runbook notes as needed
  - Done when: the dispatcher runs on a schedule in the real environment, not just via manual POST to `/api/internal/notifications/dispatch`.

- [ ] Run end-to-end notification verification against live infrastructure.
  - Directory: `scripts/`, `docs/`, and optional `artifacts/`
  - Files to change: verification scripts/runbook/artifact notes as needed
  - Done when: Match Drop, Pool B match, and New Message flows are each verified through queue creation, dispatch, provider handoff, and visible user-facing delivery.

- [ ] Tighten operational observability for notifications.
  - Directory: `src/lib/notifications/`, `src/app/api/internal/notifications/`, and `docs/`
  - Files to change: structured logs/alerts/runbook sections as needed
  - Done when: failures can be traced by event kind, channel, provider code, and user-safe retry behavior without reading raw DB rows manually.

- [ ] Backfill tracker docs to reflect current repo state.
  - Directory: `docs/todos/`
  - Files to change: `docs/todos/master-tracker.md`, `docs/todos/notifications-todo-01.md`
  - Done when: stale unchecked items are either marked complete, moved here, or removed so the docs match the implementation already in repo.

## Exit Criteria
- Notification delivery no longer depends on stub adapters.
- Scheduled dispatch is active in the deployment environment.
- The runbook reflects exact activation and rollback steps.
- The TODO docs describe only genuinely remaining work.
