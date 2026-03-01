-- Phase 1.4: RLS Coverage Fixes
-- 1. Enable RLS on `departments` (catalog table, no PII, previously unprotected)
-- 2. No changes to intentionally-wide SELECT policies (see artifact for rationale)

-- ─── 1. departments: enable RLS + read-only for authenticated ────────────────
-- departments is a seed-only catalog (id, name, created_at).
-- No INSERT/UPDATE/DELETE policies — writes only via migrations.
alter table public.departments enable row level security;

drop policy if exists "departments_select_authenticated" on public.departments;
create policy "departments_select_authenticated"
on public.departments
for select
to authenticated
using (true);

-- ─── Intentionally-wide SELECT policies — documented, not changed ────────────
-- The following tables use `using (true)` for authenticated SELECT.
-- Each is flagged below with the rationale for keeping it wide:
--
-- study_topic_lobbies (SELECT all authenticated):
--   Users browse open lobbies to find study partners. Full visibility is
--   by design — no PII is stored on the lobby row itself.
--
-- study_lobby_memberships (SELECT all authenticated):
--   Other users in the same subject area need to see lobby occupancy.
--   Rows contain user_id + lobby_id — user identity within a lobby is
--   visible to peers. Acceptable for a co-study matching product.
--   FUTURE HARDENING: Scope to members of the same subject cluster if
--   the product adds private/invite-only lobbies.
--
-- study_reliability (SELECT all authenticated):
--   Reliability scores are a social-trust signal displayed on profiles.
--   All authenticated users can read all scores (similar to a star rating).
--   No sensitive data beyond the score value.
--
-- match_drop_runs (SELECT all authenticated):
--   Internal audit table for batch match-drop jobs (pool, run_at,
--   count_matched). No PII on row. Wide SELECT is low-risk and was
--   set intentionally for transparency dashboards.
