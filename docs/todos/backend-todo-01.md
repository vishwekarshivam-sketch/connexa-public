# Backend TODO 01 (Auth + Profile APIs)

## Brief Update (2026-03-02)
- Pool-B release hardening and production smoke signoff landed on 2026-03-01.
- Auth/user-status flow exists, but API regression checks should be expanded.

## TODO
- [x] Add integration tests for `/api/auth/user-exists` edge cases.
  - Directory: `src/app/api/auth/user-exists/`
  - Files to change: `src/app/api/auth/user-exists/route.ts`, `src/app/api/auth/user-exists/route.test.ts` (create if missing)
  - Done when: tests cover invalid email, unconfirmed user, confirmed user, and RPC failure paths.

- [x] Validate consistent email domain handling across API + DB trigger/RPC logic.
  - Directory: `src/app/api/auth/user-exists/` and `supabase/migrations/`
  - Files to change: `src/app/api/auth/user-exists/route.ts`, `supabase/migrations/20260222010000_auth_user_exists_rpc.sql`, `supabase/migrations/20260220170500_restrict_to_25b_freshers.sql`
  - Done when: same normalization/validation rule is documented and enforced in API + SQL.

- [x] Return structured error payloads for onboarding/auth failures.
  - Directory: `src/app/api/auth/user-exists/`
  - Files to change: `src/app/api/auth/user-exists/route.ts`
  - Done when: all non-2xx responses include stable fields (for example `code`, `message`, `details`) and no raw internal errors leak.
