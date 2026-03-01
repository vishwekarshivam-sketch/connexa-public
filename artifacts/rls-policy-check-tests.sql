-- ─────────────────────────────────────────────────────────────────────────────
-- Connexa RLS Policy Check Tests
-- Phase 1.4 — Generated 2026-03-01
--
-- Usage: Run in Supabase SQL editor or via psql with a test harness.
--   Each block simulates a specific auth context using set_config and
--   confirms the expected row visibility / write permission.
--
-- Requires: supabase_test_helpers or manual use of set_config to
--   impersonate user IDs. Replace UUIDs below with real test user IDs.
--
-- Convention: each block has a PASS/FAIL assertion comment showing
--   the expected result. Actual assertion requires pg_tap or manual check.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Test setup: create helpers ────────────────────────────────────────────────
-- Set authenticated user for the duration of a block:
--   set local role authenticated;
--   set local "request.jwt.claims" = '{"sub":"<uuid>","role":"authenticated"}';

-- ── SECTION 1: profiles ───────────────────────────────────────────────────────

-- 1a. User can see their own profile (even if is_visible = false)
-- set local "request.jwt.claims" to '{"sub":"USER_A","role":"authenticated"}';
-- SELECT count(*) FROM public.profiles WHERE id = 'USER_A';
-- EXPECTED: 1

-- 1b. User cannot see another user's profile when is_visible = false
-- set local "request.jwt.claims" to '{"sub":"USER_B","role":"authenticated"}';
-- SELECT count(*) FROM public.profiles WHERE id = 'USER_A' AND is_visible = false;
-- EXPECTED: 0

-- 1c. User can see another user's profile when is_visible = true
-- SELECT count(*) FROM public.profiles WHERE id = 'USER_A' AND is_visible = true;
-- EXPECTED: 1

-- 1d. User can update only their own profile
-- UPDATE public.profiles SET name = 'Test' WHERE id = 'USER_B';
-- EXPECTED: UPDATE 0 (no rows — RLS blocks cross-user update)

-- ── SECTION 2: messages ───────────────────────────────────────────────────────

-- 2a. Participant can read messages in their match
-- set local "request.jwt.claims" to '{"sub":"USER_A","role":"authenticated"}';
-- SELECT count(*) FROM public.messages WHERE match_id = 'MATCH_AB';
-- EXPECTED: count > 0 (if messages exist)

-- 2b. Non-participant cannot read messages
-- set local "request.jwt.claims" to '{"sub":"USER_C","role":"authenticated"}';
-- SELECT count(*) FROM public.messages WHERE match_id = 'MATCH_AB';
-- EXPECTED: 0

-- 2c. Rate limit: inserting 5 messages in <5 seconds should succeed; 6th should fail
-- (Test manually or via application-level load test)

-- 2d. Only recipient can update seen_at (sender cannot)
-- set local "request.jwt.claims" to '{"sub":"USER_A","role":"authenticated"}';
-- -- USER_A sent a message; USER_A tries to update their own message's seen_at
-- UPDATE public.messages SET seen_at = now() WHERE sender_id = 'USER_A' AND match_id = 'MATCH_AB';
-- EXPECTED: UPDATE 0 (sender_id <> auth.uid() policy blocks self-update)

-- 2e. Trigger blocks mutation of immutable fields
-- set local "request.jwt.claims" to '{"sub":"USER_B","role":"authenticated"}';
-- -- USER_B received a message; USER_B tries to change content
-- UPDATE public.messages SET content = 'HACKED' WHERE sender_id = 'USER_A' AND match_id = 'MATCH_AB';
-- EXPECTED: ERROR 'Only seen_at can be updated on messages'

-- 2f. Idempotency: inserting same idempotency_key twice returns 23505 unique violation
-- INSERT INTO public.messages (match_id, sender_id, content, idempotency_key)
--   VALUES ('MATCH_AB', 'USER_A', 'hello', 'SOME_UUID');
-- INSERT INTO public.messages (match_id, sender_id, content, idempotency_key)
--   VALUES ('MATCH_AB', 'USER_A', 'hello', 'SOME_UUID');
-- EXPECTED: first succeeds, second returns error code 23505

-- ── SECTION 3: pool_members ───────────────────────────────────────────────────

-- 3a. Pool member can see pool_members rows for their pool
-- set local "request.jwt.claims" to '{"sub":"MEMBER_A","role":"authenticated"}';
-- SELECT count(*) FROM public.pool_members WHERE pool_id = 'POOL_1';
-- EXPECTED: count > 0

-- 3b. Non-member cannot see pool_members rows
-- set local "request.jwt.claims" to '{"sub":"NON_MEMBER","role":"authenticated"}';
-- SELECT count(*) FROM public.pool_members WHERE pool_id = 'POOL_1';
-- EXPECTED: 0

-- ── SECTION 4: pool_sessions ──────────────────────────────────────────────────

-- 4a. Pool member can see pool_sessions
-- set local "request.jwt.claims" to '{"sub":"MEMBER_A","role":"authenticated"}';
-- SELECT count(*) FROM public.pool_sessions WHERE pool_id = 'POOL_1';
-- EXPECTED: count >= 0 (no error)

-- 4b. Non-member cannot see pool_sessions
-- set local "request.jwt.claims" to '{"sub":"NON_MEMBER","role":"authenticated"}';
-- SELECT count(*) FROM public.pool_sessions WHERE pool_id = 'POOL_1';
-- EXPECTED: 0

-- ── SECTION 5: pool_boss_challenges ──────────────────────────────────────────

-- 5a. Only anchor can insert a boss challenge
-- set local "request.jwt.claims" to '{"sub":"ANCHOR_A","role":"authenticated"}';
-- INSERT INTO public.pool_boss_challenges (pool_id, created_by, title, description, reward_xp, expires_at)
--   VALUES ('POOL_1', 'ANCHOR_A', 'Test', 'Desc', 100, now() + interval '7 days');
-- EXPECTED: succeeds (anchor role)

-- 5b. Non-anchor member cannot insert a boss challenge
-- set local "request.jwt.claims" to '{"sub":"MEMBER_B","role":"authenticated"}';
-- INSERT INTO public.pool_boss_challenges (pool_id, created_by, title, description, reward_xp, expires_at)
--   VALUES ('POOL_1', 'MEMBER_B', 'Test', 'Desc', 100, now() + interval '7 days');
-- EXPECTED: ERROR or UPDATE 0 (RLS blocks non-anchor insert)

-- ── SECTION 6: pool_session_participants ──────────────────────────────────────

-- 6a. Member can view participants of their pool's sessions
-- set local "request.jwt.claims" to '{"sub":"MEMBER_A","role":"authenticated"}';
-- SELECT count(*) FROM public.pool_session_participants
--   WHERE session_id IN (SELECT id FROM public.pool_sessions WHERE pool_id = 'POOL_1');
-- EXPECTED: count >= 0

-- 6b. Non-member cannot view participants
-- set local "request.jwt.claims" to '{"sub":"NON_MEMBER","role":"authenticated"}';
-- SELECT count(*) FROM public.pool_session_participants
--   WHERE session_id IN (SELECT id FROM public.pool_sessions WHERE pool_id = 'POOL_1');
-- EXPECTED: 0

-- ── SECTION 7: study_lobby_memberships (wide SELECT) ─────────────────────────

-- 7a. Any authenticated user can see all lobby memberships (intentional)
-- set local "request.jwt.claims" to '{"sub":"ANY_USER","role":"authenticated"}';
-- SELECT count(*) FROM public.study_lobby_memberships;
-- EXPECTED: count >= 0 (no restriction on SELECT)

-- 7b. User can only insert their own membership
-- INSERT INTO public.study_lobby_memberships (lobby_id, user_id)
--   VALUES ('LOBBY_1', 'OTHER_USER');
-- EXPECTED: RLS blocks (user_id = auth.uid() required)

-- ── SECTION 8: departments (catalog, newly RLS-protected) ────────────────────

-- 8a. Authenticated user can read departments
-- set local "request.jwt.claims" to '{"sub":"ANY_USER","role":"authenticated"}';
-- SELECT count(*) FROM public.departments;
-- EXPECTED: count = 12 (seed data rows)

-- 8b. Authenticated user cannot insert/update/delete departments
-- INSERT INTO public.departments (name) VALUES ('Fake Dept');
-- EXPECTED: ERROR — no INSERT policy defined

-- ── SECTION 9: profile_birthdates (self-only CRUD) ────────────────────────────

-- 9a. User can only read their own birthdate
-- set local "request.jwt.claims" to '{"sub":"USER_A","role":"authenticated"}';
-- SELECT count(*) FROM public.profile_birthdates WHERE user_id = 'USER_B';
-- EXPECTED: 0

-- 9b. User can read their own birthdate
-- SELECT count(*) FROM public.profile_birthdates WHERE user_id = 'USER_A';
-- EXPECTED: 1 (if row exists)

-- 9c. User cannot insert birthdate for another user
-- INSERT INTO public.profile_birthdates (user_id, birthdate) VALUES ('USER_B', '2000-01-01');
-- EXPECTED: ERROR — RLS blocks

-- ── SECTION 10: likes / blocks ────────────────────────────────────────────────

-- 10a. User can see likes they sent or received
-- set local "request.jwt.claims" to '{"sub":"USER_A","role":"authenticated"}';
-- SELECT count(*) FROM public.likes WHERE from_user = 'USER_A' OR to_user = 'USER_A';
-- EXPECTED: count >= 0

-- 10b. User cannot see likes between two other users
-- SELECT count(*) FROM public.likes
--   WHERE from_user = 'USER_B' AND to_user = 'USER_C';
-- EXPECTED: 0 (neither from_user nor to_user = USER_A)

-- 10c. User cannot insert a like on behalf of another user
-- INSERT INTO public.likes (from_user, to_user, pool) VALUES ('USER_B', 'USER_C', 'A');
-- EXPECTED: ERROR — from_user must equal auth.uid()

-- ── SECTION 11: study_reliability (wide SELECT) ──────────────────────────────

-- 11a. Any authenticated user can see all reliability scores (intentional)
-- set local "request.jwt.claims" to '{"sub":"ANY_USER","role":"authenticated"}';
-- SELECT count(*) FROM public.study_reliability;
-- EXPECTED: count >= 0 (no restriction)

-- ── SECTION 12: compatibility_suggestions + pool_a_weekend_assignments ────────

-- 12a. User can only see their own compatibility suggestions
-- set local "request.jwt.claims" to '{"sub":"USER_A","role":"authenticated"}';
-- SELECT count(*) FROM public.compatibility_suggestions WHERE user_id = 'USER_B';
-- EXPECTED: 0

-- 12b. User can only see their own weekend assignment
-- SELECT count(*) FROM public.pool_a_weekend_assignments WHERE user_id = 'USER_B';
-- EXPECTED: 0
