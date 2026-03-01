alter table public.messages
  add column if not exists signal_type text not null default 'message',
  add column if not exists signal_meta jsonb not null default '{}'::jsonb;

do $$
begin
  if exists (
    select 1 from pg_constraint where conname = 'messages_signal_type_check'
  ) then
    alter table public.messages drop constraint messages_signal_type_check;
  end if;

  alter table public.messages
    add constraint messages_signal_type_check
    check (signal_type in ('message', 'doubt', 'resource', 'session_log', 'system'));
end
$$;

create index if not exists idx_messages_match_signal_created
  on public.messages (match_id, signal_type, created_at desc);

create or replace function public.messages_allow_seen_update_only()
returns trigger
language plpgsql
as $$
begin
  if new.match_id <> old.match_id
    or new.sender_id <> old.sender_id
    or new.content <> old.content
    or new.signal_type <> old.signal_type
    or coalesce(new.signal_meta, '{}'::jsonb) <> coalesce(old.signal_meta, '{}'::jsonb)
    or new.created_at <> old.created_at
    or coalesce(new.mood, '') <> coalesce(old.mood, '')
    or new.is_whisper <> old.is_whisper
    or coalesce(new.whisper_expires_at, 'epoch'::timestamptz) <> coalesce(old.whisper_expires_at, 'epoch'::timestamptz)
  then
    raise exception 'Only seen_at can be updated';
  end if;

  return new;
end;
$$;
