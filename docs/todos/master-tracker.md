# Connexa TODO Master Tracker

Last updated: 2026-03-02

## Current Status
- Pool-B release hardening and production smoke signoff completed on 2026-03-01.
- Core onboarding + app screens exist and have loading/error/validation coverage plus direct UI tests.
- Remaining work is primarily notification provider rollout plus app-wide Connexa voice implementation.

## This Week (High Priority)
- [x] Add integration tests for `/api/auth/user-exists` edge cases. _(6-8h)_
- [x] Validate consistent email domain handling across API + DB triggers. _(3-4h)_
- [x] Add structured error responses for auth onboarding failures. _(4-6h)_
- [x] Add loading/empty/error states across onboarding steps. _(6-8h)_
- [x] Verify consistent profile/pool state rendering across app tabs. _(4-6h)_
- [x] Add UI states for chat loading, no matches, and API failure fallback. _(5-7h)_

## Next Week (Medium Priority)
- [x] Add post-deploy health checks for scheduled weekend jobs. _(4-6h)_
- [x] Log and alert on Pool-B boss API non-2xx responses. _(4-6h)_
- [x] Document rollback steps for Pool-B release operations. _(2-3h)_
- [ ] Build notification data model + Match Drop notification pipeline. _(6-10h)_
- [ ] Add in-app notification feed, preferences, and delivery rules. _(8-12h)_
- [x] Tighten client-side validation messaging for prompts/details. _(3-5h)_
- [x] Add route-level tests for onboarding step transitions. _(5-7h)_
- [x] Run a responsive pass for navigation + content density on small screens. _(4-6h)_

## Source TODO Files
- `docs/todos/backend-todo-01.md`
- `docs/todos/backend-todo-02.md`
- `docs/todos/connexa-voice-todo-01.md`
- `docs/todos/frontend-todo-01.md`
- `docs/todos/frontend-todo-02.md`
- `docs/todos/notifications-todo-01.md`
- `docs/todos/notifications-rollout-todo-02.md`
