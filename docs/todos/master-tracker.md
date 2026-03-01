# Connexa TODO Master Tracker

Last updated: 2026-03-02

## Current Status
- Pool-B release hardening and production smoke signoff completed on 2026-03-01.
- Core onboarding + app screens exist and are functional.
- Remaining work is reliability, UX state coverage, consistency checks, and test depth.

## This Week (High Priority)
- [ ] Add integration tests for `/api/auth/user-exists` edge cases. _(6-8h)_
- [ ] Validate consistent email domain handling across API + DB triggers. _(3-4h)_
- [ ] Add structured error responses for auth onboarding failures. _(4-6h)_
- [ ] Add loading/empty/error states across onboarding steps. _(6-8h)_
- [ ] Verify consistent profile/pool state rendering across app tabs. _(4-6h)_
- [ ] Add UI states for chat loading, no matches, and API failure fallback. _(5-7h)_

## Next Week (Medium Priority)
- [ ] Add post-deploy health checks for scheduled weekend jobs. _(4-6h)_
- [ ] Log and alert on Pool-B boss API non-2xx responses. _(4-6h)_
- [ ] Document rollback steps for Pool-B release operations. _(2-3h)_
- [ ] Tighten client-side validation messaging for prompts/details. _(3-5h)_
- [ ] Add route-level tests for onboarding step transitions. _(5-7h)_
- [ ] Run a responsive pass for navigation + content density on small screens. _(4-6h)_

## Source TODO Files
- `docs/todos/backend-todo-01.md`
- `docs/todos/backend-todo-02.md`
- `docs/todos/frontend-todo-01.md`
- `docs/todos/frontend-todo-02.md`

