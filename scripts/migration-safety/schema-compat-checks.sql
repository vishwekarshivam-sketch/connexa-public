-- ─────────────────────────────────────────────────────────────────────────────
-- Schema Compatibility Checks
-- Connexa Phase 1.5 — Migration Safety Automation
--
-- Returns one row per check: (check_name text, passed boolean)
-- Any row with passed = false means a required schema object is missing.
-- Used by 02-schema-compat-check.sh; exit 1 if any passed = false.
-- ─────────────────────────────────────────────────────────────────────────────

with checks as (

  -- ── Core tables ──────────────────────────────────────────────────────────

  select 'table:profiles' as check_name,
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'profiles') as passed
  union all
  select 'table:messages',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'messages')
  union all
  select 'table:matches',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'matches')
  union all
  select 'table:likes',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'likes')
  union all
  select 'table:message_reactions',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'message_reactions')
  union all
  select 'table:profile_birthdates',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'profile_birthdates')
  union all
  select 'table:departments',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'departments')

  -- ── profiles columns ─────────────────────────────────────────────────────

  union all
  select 'col:profiles.programme',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'profiles'
                   and column_name = 'programme')
  union all
  select 'col:profiles.field_activity_type',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'profiles'
                   and column_name = 'field_activity_type')
  union all
  select 'col:profiles.clubs',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'profiles'
                   and column_name = 'clubs')
  union all
  select 'col:profiles.primary_pool',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'profiles'
                   and column_name = 'primary_pool')
  union all
  select 'col:profiles.pool_onboarding',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'profiles'
                   and column_name = 'pool_onboarding')

  -- ── messages columns (Phase 1.2 + Phase 1.3) ─────────────────────────────

  union all
  select 'col:messages.signal_type',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'messages'
                   and column_name = 'signal_type')
  union all
  select 'col:messages.signal_meta',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'messages'
                   and column_name = 'signal_meta')
  union all
  select 'col:messages.mood',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'messages'
                   and column_name = 'mood')
  union all
  select 'col:messages.is_whisper',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'messages'
                   and column_name = 'is_whisper')
  union all
  select 'col:messages.seen_at',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'messages'
                   and column_name = 'seen_at')
  union all
  select 'col:messages.idempotency_key',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'messages'
                   and column_name = 'idempotency_key')

  -- ── messages constraints ─────────────────────────────────────────────────

  union all
  select 'constraint:messages_signal_type_check',
         exists (select 1 from pg_constraint
                 where conname = 'messages_signal_type_check')
  union all
  select 'constraint:messages_mood_check',
         exists (select 1 from pg_constraint
                 where conname = 'messages_mood_check')
  union all
  select 'constraint:messages_resource_url_check',
         exists (select 1 from pg_constraint
                 where conname = 'messages_resource_url_check')

  -- ── messages indexes ─────────────────────────────────────────────────────

  union all
  select 'index:idx_messages_idempotency_key',
         exists (select 1 from pg_indexes
                 where schemaname = 'public' and tablename = 'messages'
                   and indexname = 'idx_messages_idempotency_key')
  union all
  select 'index:idx_messages_match_signal_created',
         exists (select 1 from pg_indexes
                 where schemaname = 'public' and tablename = 'messages'
                   and indexname = 'idx_messages_match_signal_created')
  union all
  select 'index:idx_messages_match_seen',
         exists (select 1 from pg_indexes
                 where schemaname = 'public' and tablename = 'messages'
                   and indexname = 'idx_messages_match_seen')

  -- ── messages triggers ────────────────────────────────────────────────────

  union all
  select 'trigger:trg_messages_seen_update_only',
         exists (select 1 from pg_trigger
                 where tgname = 'trg_messages_seen_update_only')

  -- ── Pool B tables ─────────────────────────────────────────────────────────

  union all
  select 'table:study_pools',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'study_pools')
  union all
  select 'table:pool_members',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'pool_members')
  union all
  select 'table:pool_sessions',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'pool_sessions')
  union all
  select 'table:pool_session_participants',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'pool_session_participants')
  union all
  select 'table:pool_session_presence',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'pool_session_presence')
  union all
  select 'table:pool_streak_events',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'pool_streak_events')
  union all
  select 'table:pool_boss_challenges',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'pool_boss_challenges')

  -- ── Pool B columns ────────────────────────────────────────────────────────

  union all
  select 'col:pool_sessions.accepted_by',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'pool_sessions'
                   and column_name = 'accepted_by')
  union all
  select 'col:pool_sessions.auto_close_at',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'pool_sessions'
                   and column_name = 'auto_close_at')
  union all
  select 'col:pool_sessions.declaration',
         exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'pool_sessions'
                   and column_name = 'declaration')

  -- ── Study corridor tables ─────────────────────────────────────────────────

  union all
  select 'table:study_pool_sessions',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'study_pool_sessions')
  union all
  select 'table:study_topic_lobbies',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'study_topic_lobbies')
  union all
  select 'table:study_lobby_memberships',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'study_lobby_memberships')
  union all
  select 'table:study_reliability',
         exists (select 1 from information_schema.tables
                 where table_schema = 'public' and table_name = 'study_reliability')

  -- ── RLS enabled on all user-data tables ──────────────────────────────────

  union all
  select 'rls:profiles',
         (select relrowsecurity from pg_class
          where relname = 'profiles' and relnamespace = 'public'::regnamespace)
  union all
  select 'rls:messages',
         (select relrowsecurity from pg_class
          where relname = 'messages' and relnamespace = 'public'::regnamespace)
  union all
  select 'rls:likes',
         (select relrowsecurity from pg_class
          where relname = 'likes' and relnamespace = 'public'::regnamespace)
  union all
  select 'rls:matches',
         (select relrowsecurity from pg_class
          where relname = 'matches' and relnamespace = 'public'::regnamespace)
  union all
  select 'rls:pool_members',
         (select relrowsecurity from pg_class
          where relname = 'pool_members' and relnamespace = 'public'::regnamespace)
  union all
  select 'rls:pool_sessions',
         (select relrowsecurity from pg_class
          where relname = 'pool_sessions' and relnamespace = 'public'::regnamespace)
  union all
  select 'rls:pool_boss_challenges',
         (select relrowsecurity from pg_class
          where relname = 'pool_boss_challenges' and relnamespace = 'public'::regnamespace)
  union all
  select 'rls:departments',
         (select relrowsecurity from pg_class
          where relname = 'departments' and relnamespace = 'public'::regnamespace)
  union all
  select 'rls:profile_birthdates',
         (select relrowsecurity from pg_class
          where relname = 'profile_birthdates' and relnamespace = 'public'::regnamespace)

  -- ── Critical security-definer functions ──────────────────────────────────

  union all
  select 'fn:messages_rate_ok',
         exists (select 1 from pg_proc p
                 join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'messages_rate_ok')
  union all
  select 'fn:pool_b_is_active_member',
         exists (select 1 from pg_proc p
                 join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'pool_b_is_active_member')
  union all
  select 'fn:pool_b_is_anchor',
         exists (select 1 from pg_proc p
                 join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'pool_b_is_anchor')
  union all
  select 'fn:auth_user_exists',
         exists (select 1 from pg_proc p
                 join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'auth_user_exists')
  union all
  select 'fn:auth_user_status',
         exists (select 1 from pg_proc p
                 join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'auth_user_status')

  -- ── Auth triggers ────────────────────────────────────────────────────────

  union all
  select 'trigger:trg_create_profile_for_auth_user',
         exists (select 1 from pg_trigger
                 where tgname = 'trg_create_profile_for_auth_user')

)

select check_name, passed
from checks
order by passed asc, check_name asc;
