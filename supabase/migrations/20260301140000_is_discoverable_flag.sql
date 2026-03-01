-- ─── is_discoverable opt-out flag ────────────────────────────────────────────
-- Adds a user-controlled opt-out toggle for discovery.
-- Default true: all existing users remain discoverable.
-- Distinct from is_visible (system-level) — is_discoverable is user-controlled.
-- Governance decision 4: approved 2026-03-01.

alter table public.profiles
  add column if not exists is_discoverable boolean not null default true;

comment on column public.profiles.is_discoverable is
  'User-controlled opt-out from Discover surface. true = appear in discovery (default). false = hidden from all discovery queries.';

-- Index: Discover queries filter by both is_visible and is_discoverable.
create index if not exists idx_profiles_discoverable
  on public.profiles (is_discoverable)
  where is_discoverable = true;
