# Connexa Backend/DB Strict TODO

Scope: backend + database only.

Out of scope: frontend UI, CSS, copy polish, responsive work.

Project root: `/Users/shivamvishwekar/Documents/connexa-codex`

## Working rule
- Keep changes minimal and local.
- Prefer new migrations over editing old migrations.
- Reuse existing Supabase + route patterns already present in `src/app/api/study/*` and `supabase/migrations/*`.

## Primary reference files
- Blueprint source:
  - `/Users/shivamvishwekar/Documents/CONNEXA (CLASSFIED) BLUEPRINTS/to read fully/connexa-core-features-blueprint-engineering.html`
- Existing DB patterns:
  - `/Users/shivamvishwekar/Documents/connexa-codex/supabase/migrations/20260227010000_pool_b_corridor_v1_features.sql`
  - `/Users/shivamvishwekar/Documents/connexa-codex/supabase/migrations/20260301130000_rls_coverage_fixes.sql`
  - `/Users/shivamvishwekar/Documents/connexa-codex/supabase/migrations/20260301140000_is_discoverable_flag.sql`
  - `/Users/shivamvishwekar/Documents/connexa-codex/supabase/migrations/20260301150000_hybrid_account_deletion.sql`
- Existing API patterns:
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/study/session/route.ts`
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/study/checkpoint/route.ts`
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/account/route.ts`
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/pool-b/pools/[id]/route.ts`

## Delivery order
1. Schema
2. RLS
3. RPCs
4. REST routes
5. schedulers/jobs
6. tests

## TODO

### 1. Extend `profiles`
- Status: not done
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/supabase/migrations`
- Create:
  - new migration: `add_profiles_ai_mode_fields.sql`
- Add fields:
  - `match_mode text`
  - `ai_consent boolean`
  - `avatar_profile jsonb`
- Constraints:
  - `match_mode in ('ai','manual')`
  - `ai_consent default false`
  - `avatar_profile default '{}'::jsonb`
- Optional index:
  - GIN on `avatar_profile` only if actually queried
- Done when:
  - schema exists
  - safe defaults exist
  - no existing insert/update path breaks

### 2. Extend `matches`
- Status: not done
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/supabase/migrations`
- Create:
  - new migration: `add_matches_intent_route_reveal_fields.sql`
- Add fields:
  - `relationship_intent text`
  - `route_reveal_state text`
  - `route_reveal_unlocked_at timestamptz`
- Constraints:
  - `relationship_intent in ('friendship','dating')`
  - `route_reveal_state in ('locked','unlocked')`
- Index:
  - btree on `route_reveal_state`
- Done when:
  - fields exist
  - current match reads still work

### 3. Create Tea tables
- Status: not done
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/supabase/migrations`
- Create:
  - new migration: `create_tea_tables.sql`
- Tables:
  - `tea_posts`
  - `tea_comments`
  - `tea_votes`
- Minimum columns:
  - `tea_posts`: `id`, `author_id`, `is_anonymous`, `content`, `media_url`, `media_type`, `hot_score`, `created_at`, `status`
  - `tea_comments`: `id`, `post_id`, `author_id`, `is_anonymous`, `content`, `created_at`, `status`
  - `tea_votes`: `post_id`, `user_id`, `vote`, `created_at`
- Constraints:
  - `media_type in ('image','gif') or null`
  - `vote = 1`
  - unique `(post_id,user_id)` on `tea_votes`
- Indexes:
  - `tea_posts(status, hot_score desc, created_at desc)`
  - `tea_comments(post_id, created_at)`
- Done when:
  - all 3 tables exist
  - insert/select path shape matches blueprint

### 4. Create `conversation_mode_shifts`
- Status: not done
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/supabase/migrations`
- Create:
  - new migration: `create_conversation_mode_shifts.sql`
- Columns:
  - `id`, `match_id`, `from_user`, `to_mode`, `status`, `acted_by`, timestamps
- Constraints:
  - `status in ('requested','accepted','declined','cancelled')`
- Indexes:
  - `(match_id,status)`
- Done when:
  - one active request per match/mode can be enforced cleanly

### 5. Create `moderation_strikes`
- Status: not done
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/supabase/migrations`
- Create:
  - new migration: `create_moderation_strikes.sql`
- Columns:
  - `user_id`, `strikes`, `last_reason`, `is_banned`, timestamps
- Constraints:
  - one row per user
  - `strikes >= 0`
- Done when:
  - warning/ban state can be written atomically

### 6. RLS for Tea + mode-shifts
- Status: not done
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/supabase/migrations`
- Extend migration set with explicit policies for:
  - `tea_posts`
  - `tea_comments`
  - `tea_votes`
  - `conversation_mode_shifts`
- Policy requirements:
  - authenticated users can select active Tea content
  - author can write/delete own Tea content unless moderation lock is introduced
  - users can insert/update only their own votes
  - only match participants can select/insert/update mode-shift rows
- Reference style:
  - `/Users/shivamvishwekar/Documents/connexa-codex/supabase/migrations/20260227010000_pool_b_corridor_v1_features.sql`
- Done when:
  - all policy names are explicit
  - no `anon` leakage

### 7. RPC: route reveal state
- Status: not done
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/supabase/migrations`
- Create:
  - new migration: `rpc_get_route_reveal_state.sql`
- Function:
  - `rpc_get_route_reveal_state(match_id uuid)`
- Return:
  - `route_reveal_state`
  - optional route/path payload
  - no ETA fields
- Security:
  - only match participants should be able to use it
- Done when:
  - RPC returns locked/unlocked deterministically

### 8. API: match mode persistence
- Status: not done
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/match`
- Create:
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/match/mode/route.ts`
- Input:
  - `match_mode`
  - preference object
  - consent state
- Writes:
  - `profiles.match_mode`
  - `profiles.ai_consent`
- Return:
  - effective saved mode snapshot
- Reference:
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/account/route.ts`
- Done when:
  - route validates auth
  - route validates enum values
  - route writes to DB only, no local-only behavior

### 9. API: Tea post
- Status: not done
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/tea`
- Create:
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/tea/post/route.ts`
- Input:
  - `content`
  - optional `media_url`
  - optional `media_type`
  - `is_anonymous`
- Writes:
  - `tea_posts`
- Must call moderation write path before final active state
- Done when:
  - invalid media type is rejected
  - unauthenticated write is rejected

### 10. API: Tea vote
- Status: not done
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/tea`
- Create:
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/tea/vote/route.ts`
- Input:
  - `post_id`
  - `vote`
- Writes:
  - upsert into `tea_votes`
  - recompute `tea_posts.hot_score`
- Done when:
  - repeated vote by same user is idempotent

### 11. API: conversation mode shift
- Status: not done
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/matches`
- Create:
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/matches/mode-shift/route.ts`
- Input:
  - `match_id`
  - `target_mode`
  - `action`
- Actions:
  - create request
  - accept
  - decline
  - cancel
- Writes:
  - `conversation_mode_shifts`
  - possibly `matches.relationship_intent` if mutual accept contract requires it
- Done when:
  - only participants can act
  - invalid state transitions are rejected

### 12. Moderation write path
- Status: not done
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/lib`
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/tea`
- Create:
  - shared moderation helper if needed, e.g. `src/lib/moderation.ts`
- Responsibilities:
  - evaluate Tea content result
  - increment `moderation_strikes`
  - set `is_banned` after threshold rule
  - keep blocked content out of active feed
- Done when:
  - first violation can warn
  - repeat violation can ban

### 13. Scheduler/job layer
- Status: not done
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/supabase/migrations`
- Add jobs for:
  - Tea hot-score recompute
  - study-session auto-close sweeper if current lazy-close behavior is insufficient for blueprint
  - moderation strike escalation watcher only if not handled synchronously
- Done when:
  - each job has exact function target
  - cron names are stable and inspectable

### 14. Backend tests
- Status: mostly not done for blueprint additions
- Directory:
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api`
- Create tests for:
  - `api/match/mode`
  - `api/tea/post`
  - `api/tea/vote`
  - `api/matches/mode-shift`
  - `rpc_get_route_reveal_state` behavior at DB integration level if test harness exists
- Reference test style:
  - `/Users/shivamvishwekar/Documents/connexa-codex/src/app/api/auth/user-exists/route.test.ts`
- Done when:
  - auth rejection
  - invalid payload rejection
  - happy path
  - forbidden participant path
  - idempotency path where applicable

## Current repo items already usable
- Keep and extend, do not rebuild:
  - `study_pool_sessions`
  - `study_session_checkpoints`
  - `study_session_presence`
  - `study_reliability`
  - `/api/study/session`
  - `/api/study/checkpoint`
  - `/api/study/presence`
  - `/api/study/rematch`

## Recommended implementation batches

### Batch A
- profiles extension
- matches extension
- Tea tables
- mode-shifts table
- moderation_strikes table

### Batch B
- RLS for all new tables
- `rpc_get_route_reveal_state`

### Batch C
- `/api/match/mode`
- `/api/tea/post`
- `/api/tea/vote`
- `/api/matches/mode-shift`

### Batch D
- moderation helper
- scheduled jobs
- tests

## Hard stop list
- Do not touch:
  - `src/app/(app)/tea/page.tsx`
  - `src/app/(app)/discover/page.tsx`
  - `src/app/(app)/chat/page.tsx`
  - `src/app/(app)/chat/[matchId]/page.tsx`
  - `src/app/(app)/matches/page.tsx`
  - `src/app/(app)/settings/page.tsx`
- Exception:
  - only change frontend files later when backend contracts are complete.

## Exit criteria
- All new schema ships through migrations only.
- All new tables have RLS.
- All new routes enforce auth.
- Tea writes can be moderated.
- AI mode is persisted server-side, not local-only.
- Route reveal can be queried through RPC.
- Existing Pool B study/session flows remain working.
