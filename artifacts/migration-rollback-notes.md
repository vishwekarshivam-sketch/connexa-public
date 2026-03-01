# Migration Rollback Notes
**Project:** Connexa
**Generated:** 2026-03-01
**Scope:** All migrations through Phase 1.4

> **Convention:** Rollbacks are listed from newest to oldest (reverse-apply order).
> Data-destructive rollbacks are marked **⚠️ DATA LOSS**.
> All DDL rollbacks should be run in a single transaction where possible.

---

## Batch 22 — RLS Coverage Fixes
**File:** `20260301130000_rls_coverage_fixes.sql`
**What it does:** Enables RLS on `departments`; adds SELECT policy for authenticated.
**Risk:** Low. No data changes.
**Rollback:**
```sql
drop policy if exists "departments_select_authenticated" on public.departments;
alter table public.departments disable row level security;
```

---

## Batch 21 — Chat Consistency Guards
**File:** `20260301120000_chat_consistency_guards.sql`
**What it does:** Adds `idempotency_key` column + index to `messages`; tightens seen_at trigger; adds `messages_resource_url_check`; adds `messages_rate_ok()` + updates INSERT RLS.
**Risk:** Medium. Removing the idempotency key or rate-limit guard degrades data integrity.
**Rollback:**
```sql
-- 1. Restore original INSERT policy (without rate check)
drop policy if exists "messages_insert_participant" on public.messages;
create policy "messages_insert_participant"
on public.messages for insert to authenticated
with check (
  sender_id = auth.uid()
  and exists (
    select 1 from public.matches m
    where m.id = messages.match_id
      and (m.user1 = auth.uid() or m.user2 = auth.uid())
      and m.status = 'active'
  )
);

-- 2. Drop rate-ok function
drop function if exists public.messages_rate_ok();

-- 3. Drop resource URL constraint
alter table public.messages
  drop constraint if exists messages_resource_url_check;

-- 4. Drop idempotency index + column
drop index if exists public.idx_messages_idempotency_key;
alter table public.messages drop column if exists idempotency_key;

-- 5. Restore prior trigger function (signal_type guard, no idempotency_key check)
-- (redeploy 20260228180000_messages_signal_types.sql to restore previous version)
```

---

## Batch 20 — Pool B Boss Challenges
**File:** `20260228193000_pool_b_boss_challenges.sql`
**What it does:** Creates `pool_boss_challenges` table with RLS.
**Risk:** Medium. **⚠️ DATA LOSS** — drops boss challenge data.
**Rollback:**
```sql
drop table if exists public.pool_boss_challenges;
drop function if exists public.pool_b_is_anchor(uuid);
```
> Ensure no app code references `pool_boss_challenges` before rolling back.

---

## Batch 19 — Messages Signal Types
**File:** `20260228180000_messages_signal_types.sql`
**What it does:** Adds `signal_type`, `signal_meta` columns to `messages`; adds `messages_signal_type_check` constraint and index.
**Risk:** High. **⚠️ DATA LOSS** — dropping columns removes all signal metadata.
**Rollback:**
```sql
drop index if exists public.idx_messages_match_signal_created;
alter table public.messages
  drop constraint if exists messages_signal_type_check,
  drop column if exists signal_meta,
  drop column if exists signal_type;
```
> This will break chat features that send signals (doubt, resource, session_log).

---

## Batch 18 — Pool B Session Handshake
**File:** `20260228163000_pool_b_session_handshake.sql`
**What it does:** Creates `pool_session_participants` table; adds `accepted_by`, `started_at`, `auto_close_at`, `extend_*`, `close_reason`, `reflection`, `declaration` columns to `pool_sessions`.
**Risk:** High. **⚠️ DATA LOSS** — drops participant records and session metadata.
**Rollback:**
```sql
-- 1. Drop participants table
drop table if exists public.pool_session_participants;

-- 2. Drop added session columns
alter table public.pool_sessions
  drop column if exists accepted_by,
  drop column if exists started_at,
  drop column if exists auto_close_at,
  drop column if exists extend_requested_by,
  drop column if exists extend_requested_at,
  drop column if exists extend_minutes,
  drop column if exists close_reason,
  drop column if exists reflection,
  drop column if exists declaration;
```

---

## Batch 17 — Pool B V2 MVP
**File:** `20260228150000_pool_b_v2_mvp.sql`
**What it does:** Creates `pool_members`, `pool_sessions`, `pool_session_presence`, `pool_streak_events`; adds `pool_b_is_active_member()` function.
**Risk:** High. **⚠️ DATA LOSS** — drops all pool membership, session, presence, and streak data.
**Rollback:**
```sql
drop table if exists public.pool_streak_events;
drop table if exists public.pool_session_presence;
drop table if exists public.pool_sessions;
drop table if exists public.pool_members;
drop function if exists public.pool_b_is_active_member(uuid);
```
> Run Batch 18 rollback before this one.

---

## Batch 16 — Pool Onboarding State
**File:** `20260227153000_pool_onboarding_state.sql`
**What it does:** Adds `primary_pool`, `pool_onboarding` columns to `profiles`; adds `profiles_primary_pool_check` constraint.
**Risk:** Medium. **⚠️ DATA LOSS** — drops onboarding state for all users.
**Rollback:**
```sql
alter table public.profiles
  drop constraint if exists profiles_primary_pool_check,
  drop column if exists pool_onboarding,
  drop column if exists primary_pool;
```

---

## Batch 15 — Pool B Corridor + Study Features
**File:** `20260227010000_pool_b_corridor_v1_features.sql`
**What it does:** Creates `study_pool_sessions`, `study_session_checkpoints`, `study_session_presence`, `study_topic_lobbies`, `study_lobby_memberships`, `study_rematch_requests`, `study_reliability`, `study_pools`; adds `pool_b_is_active_member()`.
**Risk:** High. **⚠️ DATA LOSS** — drops all study session and lobby data.
**Rollback:**
```sql
drop table if exists public.study_pools;
drop table if exists public.study_reliability;
drop table if exists public.study_rematch_requests;
drop table if exists public.study_lobby_memberships;
drop table if exists public.study_topic_lobbies;
drop table if exists public.study_session_presence;
drop table if exists public.study_session_checkpoints;
drop table if exists public.study_pool_sessions;
drop function if exists public.pool_b_is_active_member(uuid);
```

---

## Batch 14 — Chat Phase 1.2 Schema
**File:** `20260226170000_chat_phase12_schema.sql`
**What it does:** Creates `message_reactions`; adds `mood`, `is_whisper`, `whisper_expires_at`, `seen_at` to `messages`; adds mood/glyph constraints; adds `messages_update_seen_by_recipient` RLS policy; adds `trg_messages_seen_update_only` trigger.
**Risk:** High. **⚠️ DATA LOSS** — drops all message reactions.
**Rollback:**
```sql
drop trigger if exists trg_messages_seen_update_only on public.messages;
drop function if exists public.messages_allow_seen_update_only();

drop policy if exists "messages_update_seen_by_recipient" on public.messages;

drop table if exists public.message_reactions;

alter table public.messages
  drop constraint if exists messages_mood_check,
  drop column if exists seen_at,
  drop column if exists whisper_expires_at,
  drop column if exists is_whisper,
  drop column if exists mood;
```

---

## Batch 13 — Seed Discover Preview Profiles
**File:** `20260224143000_seed_discover_preview_profiles.sql`
**What it does:** Data-only seed — populates up to 5 profiles with dummy names/photos/interests and inserts likes targeting a specific user.
**Risk:** Low (data only, no schema changes).
**Rollback:**
```sql
-- Remove seeded likes (inserted with pool='A', from seeded profiles)
-- Identify seeded profile IDs by name (Aarav, Meera, Kabir, Isha, Rohan) and
-- delete their likes targeting the original seed target user.
-- Exact rollback requires knowing the seed target's UUID.
-- Manual cleanup: UPDATE profiles SET onboarding_completed = false WHERE name IN ('Aarav','Meera','Kabir','Isha','Rohan');
```
> This is a dev/staging-only seed; no rollback needed for production.

---

## Batch 12 — Profiles Curriculars Columns
**File:** `20260224013000_add_profiles_curriculars.sql`
**What it does:** Adds `field_activity_type`, `field_activity_sub`, `clubs` columns to `profiles`.
**Risk:** Medium. **⚠️ DATA LOSS** — drops extracurricular data.
**Rollback:**
```sql
alter table public.profiles
  drop column if exists clubs,
  drop column if exists field_activity_sub,
  drop column if exists field_activity_type;
```

---

## Batch 11 — Departments Catalog
**File:** `20260224001015_create_departments_catalog.sql`
**What it does:** Creates `departments` table and seeds 12 IITB departments.
**Risk:** Low. No user data.
**Rollback:**
```sql
drop table if exists public.departments;
```

---

## Batch 10 — Profiles Programme Column
**File:** `20260223235328_add_profiles_programme.sql`
**What it does:** Adds `programme` column to `profiles`.
**Risk:** Medium. **⚠️ DATA LOSS** — drops programme data.
**Rollback:**
```sql
alter table public.profiles drop column if exists programme;
```

---

## Batch 9 — Profile Birthdates Table
**File:** `20260222111000_add_profile_birthdates_table.sql`
**What it does:** Creates `profile_birthdates` table with RLS.
**Risk:** Medium. **⚠️ DATA LOSS** — drops all birthdate records.
**Rollback:**
```sql
drop table if exists public.profile_birthdates;
```

---

## Batch 8 — Auth User Status RPC
**File:** `20260222130500_auth_user_status_rpc.sql`
**What it does:** Creates `auth_user_status(text)` RPC function.
**Risk:** Low. Removing breaks the login flow's email-status check.
**Rollback:**
```sql
revoke execute on function public.auth_user_status(text) from anon, authenticated, service_role;
drop function if exists public.auth_user_status(text);
```

---

## Batch 7 — Cleanup Unverified Auth Users Cron
**File:** `20260222101500_cleanup_unverified_auth_users.sql`
**What it does:** Adds pg_cron job to delete unverified auth users older than 24h.
**Risk:** Low to Medium. Removing stops the cleanup job; unverified users accumulate.
**Rollback:**
```sql
select cron.unschedule('connexa_cleanup_unverified_auth_users_hourly');
drop function if exists public.cleanup_unverified_auth_users_older_than_24h();
```

---

## Batch 6 — Profile-on-Email-Confirmation Trigger
**File:** `20260222094500_create_profiles_only_after_email_confirmation.sql`
**What it does:** Creates triggers on `auth.users` to auto-create profiles only after email confirmation.
**Risk:** Medium. Removing means new signups won't auto-get a profile row.
**Rollback:**
```sql
drop trigger if exists trg_create_profile_on_email_confirmed on auth.users;
drop trigger if exists trg_create_profile_for_auth_user on auth.users;
drop function if exists public.create_profile_for_confirmed_auth_user();
```

---

## Batch 5 — Auth User Exists RPC
**File:** `20260222010000_auth_user_exists_rpc.sql`
**What it does:** Creates `auth_user_exists(text)` RPC function.
**Risk:** Low. Removing breaks the signup flow's email-exists check.
**Rollback:**
```sql
revoke execute on function public.auth_user_exists(text) from anon, authenticated, service_role;
drop function if exists public.auth_user_exists(text);
```

---

## Batch 4 — Weekend Drop Cron Jobs
**File:** `20260220190500_schedule_weekend_drop_jobs.sql`
**What it does:** Schedules two pg_cron jobs for Friday + Saturday 9 PM IST match drops.
**Risk:** Low. Removing stops the weekly match-drop automation.
**Rollback:**
```sql
do $$
declare rec record;
begin
  for rec in select jobid from cron.job
    where jobname in (
      'connexa_pool_a_drop_friday_9pm_ist',
      'connexa_pool_a_drop_saturday_9pm_ist'
    )
  loop
    perform cron.unschedule(rec.jobid);
  end loop;
end $$;
```

---

## Batch 3 — IITB Email Restriction Trigger
**File:** `20260220170500_restrict_to_25b_freshers.sql`
**What it does:** Adds `enforce_iitb_email()` trigger blocking non-IITB signups.
**Risk:** High — removing allows any email to sign up.
**Rollback:**
```sql
drop trigger if exists enforce_iitb_email on auth.users;
drop function if exists public.enforce_iitb_email();
```
> **Do not roll this back in production** without replacing with an equivalent access control.

---

## Batch 2 — Auth + Profile Hardening
**File:** `20260220143000_auth_and_profile_hardening.sql`
**What it does:** Creates `pool_a_weekend_assignments`, `compatibility_suggestions`, `match_drop_runs`; adds RLS policies; adds `run_due_match_drops()` function.
**Risk:** High. **⚠️ DATA LOSS** — drops weekend assignment and compatibility suggestion data.
**Rollback:**
```sql
drop table if exists public.match_drop_runs;
drop table if exists public.compatibility_suggestions;
drop table if exists public.pool_a_weekend_assignments;
drop function if exists public.run_due_match_drops();
```

---

## Batch 1 — Init Core Schema
**File:** `20260220130000_init_connexa_codex.sql`
**What it does:** Creates the entire core schema: `profiles`, `likes`, `blocks`, `matches`, `messages`; all RLS policies; match_pool enum; all initial indexes.
**Risk:** Critical. **⚠️ TOTAL DATA LOSS** — drops all user data.
**Rollback:** Not applicable in production. In local/staging only:
```sql
-- Last resort local reset:
-- supabase db reset
-- This wipes all data and re-runs all migrations from scratch.
```
> This batch is **irreversible in production**. The only recovery path is restoring from a DB backup.

---

## Rollback Execution Checklist

Before executing any rollback:
- [ ] Confirm a recent DB backup exists and is restorable
- [ ] Announce maintenance window to stakeholders
- [ ] Disable write traffic to the affected tables (set app to maintenance mode)
- [ ] Execute rollback SQL in a transaction: `BEGIN; ... ROLLBACK;` to dry-run first
- [ ] Verify with `\d table_name` that schema matches expected state
- [ ] Re-run `./scripts/migration-safety/02-schema-compat-check.sh staging` to confirm compat
- [ ] Re-enable traffic and monitor error rates for 15 minutes
