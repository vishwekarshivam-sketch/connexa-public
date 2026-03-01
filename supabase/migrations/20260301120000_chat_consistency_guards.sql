-- Phase 1.3: Chat/Data Consistency Guards
-- 1. Idempotency key on messages (prevents duplicate inserts on retry)
-- 2. Tighten seen_at trigger (forward-only transition)
-- 3. Resource signal URL validation in signal_meta
-- 4. Anti-spam: rate-limit function for message inserts

-- ─── 1. Idempotency key ──────────────────────────────────────────────────────
alter table public.messages
  add column if not exists idempotency_key uuid;

-- Partial unique index: when idempotency_key is set, enforce uniqueness
create unique index if not exists idx_messages_idempotency_key
  on public.messages (idempotency_key)
  where idempotency_key is not null;

-- ─── 2. Tighten immutable-column trigger ─────────────────────────────────────
-- seen_at: allow null→timestamp transition only (no unsetting)
create or replace function public.messages_allow_seen_update_only()
returns trigger
language plpgsql
as $$
begin
  -- Block mutation of all immutable columns
  if new.match_id <> old.match_id
    or new.sender_id <> old.sender_id
    or new.content <> old.content
    or new.signal_type <> old.signal_type
    or coalesce(new.signal_meta, '{}'::jsonb) <> coalesce(old.signal_meta, '{}'::jsonb)
    or new.created_at <> old.created_at
    or coalesce(new.mood, '') <> coalesce(old.mood, '')
    or new.is_whisper <> old.is_whisper
    or coalesce(new.whisper_expires_at, 'epoch'::timestamptz) <> coalesce(old.whisper_expires_at, 'epoch'::timestamptz)
    or coalesce(new.idempotency_key::text, '') <> coalesce(old.idempotency_key::text, '')
  then
    raise exception 'Only seen_at can be updated on messages';
  end if;

  -- seen_at can only be set (null → timestamp), never unset
  if old.seen_at is not null and new.seen_at is null then
    raise exception 'seen_at cannot be cleared once set';
  end if;

  return new;
end;
$$;

-- Re-attach trigger (already exists, function replaced above)
drop trigger if exists trg_messages_seen_update_only on public.messages;
create trigger trg_messages_seen_update_only
before update on public.messages
for each row
execute function public.messages_allow_seen_update_only();

-- ─── 3. Resource signal_meta URL validation ───────────────────────────────────
-- When signal_type = 'resource', signal_meta.url must be a valid http(s) URL
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'messages_resource_url_check'
  ) then
    alter table public.messages
      add constraint messages_resource_url_check
      check (
        signal_type <> 'resource'
        or (
          signal_meta ? 'url'
          and (signal_meta->>'url') ~ '^https?://.{1,2000}$'
        )
      );
  end if;
end
$$;

-- ─── 4. Anti-spam: per-user rate-limit function ───────────────────────────────
-- Returns true if the user has sent fewer than 5 messages in the last 5 seconds.
-- Used as an RLS WITH CHECK guard on messages INSERT.
create or replace function public.messages_rate_ok()
returns boolean
language sql
stable
security definer
as $$
  select count(*) < 5
  from public.messages
  where sender_id = auth.uid()
    and created_at > now() - interval '5 seconds';
$$;

-- Update the INSERT RLS policy on messages to include the rate check.
-- (We drop and recreate only the insert policy to avoid touching select/update/delete.)
drop policy if exists "messages_insert_participant" on public.messages;
create policy "messages_insert_participant"
on public.messages
for insert
to authenticated
with check (
  sender_id = auth.uid()
  and messages_rate_ok()
  and exists (
    select 1
    from public.matches m
    where m.id = messages.match_id
      and (m.user1 = auth.uid() or m.user2 = auth.uid())
      and m.status = 'active'
  )
);
