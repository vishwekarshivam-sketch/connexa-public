-- ─── Hybrid account deletion — FK adjustments ────────────────────────────────
-- Governance decision 1: hybrid deletion.
--   - auth.users deleted → profiles cascade-deleted (existing behaviour)
--   - messages: sender_id SET NULL (messages retained, author anonymised)
--   - pool_session_participants: user_id SET NULL (session records retained,
--     participant anonymised — aggregate completion stats preserved)
-- Approved 2026-03-01.

-- ── messages.sender_id ───────────────────────────────────────────────────────
-- Original: NOT NULL ... ON DELETE CASCADE
-- New:      nullable  ... ON DELETE SET NULL

alter table public.messages
  drop constraint if exists messages_sender_id_fkey;

alter table public.messages
  alter column sender_id drop not null;

alter table public.messages
  add constraint messages_sender_id_fkey
  foreign key (sender_id) references auth.users(id) on delete set null;

-- ── pool_session_participants.user_id ─────────────────────────────────────────
-- Original: NOT NULL ... ON DELETE CASCADE
-- New:      nullable  ... ON DELETE SET NULL
-- Note: unique (session_id, user_id) still holds — PostgreSQL treats NULLs as
-- distinct in unique indexes, so multiple anonymised rows are allowed.

alter table public.pool_session_participants
  drop constraint if exists pool_session_participants_user_id_fkey;

alter table public.pool_session_participants
  alter column user_id drop not null;

alter table public.pool_session_participants
  add constraint pool_session_participants_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete set null;

-- ── delete_account() security-definer helper ──────────────────────────────────
-- Called by the DELETE /api/account route via the service role client.
-- Wraps auth.users deletion so the cascade behaviour above fires atomically.
-- The actual deletion still goes through the admin API; this function is a
-- no-op wrapper kept here for documentation and potential future RPC use.

create or replace function public.soft_anonymise_deleted_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- When a profile is cascade-deleted (auth.users deleted), update any
  -- remaining references that aren't already handled by FK SET NULL.
  -- Currently a no-op — FK SET NULL rules on messages and participants
  -- handle anonymisation automatically.
  return old;
end;
$$;

drop trigger if exists trg_profile_anonymise_on_delete on public.profiles;
create trigger trg_profile_anonymise_on_delete
  after delete on public.profiles
  for each row
  execute function public.soft_anonymise_deleted_user();
