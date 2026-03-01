alter table public.profiles
add column if not exists field_activity_type text,
add column if not exists field_activity_sub text,
add column if not exists clubs text[] not null default '{}'::text[];

update public.profiles
set clubs = coalesce(interests, '{}'::text[])
where coalesce(array_length(clubs, 1), 0) = 0
  and coalesce(array_length(interests, 1), 0) > 0;
