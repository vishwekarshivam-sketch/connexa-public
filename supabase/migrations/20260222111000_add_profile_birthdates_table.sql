create table if not exists public.profile_birthdates (
  user_id uuid primary key references auth.users(id) on delete cascade,
  dob date not null,
  zodiac_sign text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profile_birthdates_dob_not_future check (dob <= current_date),
  constraint profile_birthdates_dob_min check (dob >= date '1990-01-01')
);

create index if not exists idx_profile_birthdates_dob on public.profile_birthdates (dob);

drop trigger if exists trg_profile_birthdates_set_updated_at on public.profile_birthdates;
create trigger trg_profile_birthdates_set_updated_at
before update on public.profile_birthdates
for each row
execute function public.set_updated_at();

alter table public.profile_birthdates enable row level security;

drop policy if exists "profile_birthdates_select_self" on public.profile_birthdates;
create policy "profile_birthdates_select_self"
on public.profile_birthdates
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "profile_birthdates_insert_self" on public.profile_birthdates;
create policy "profile_birthdates_insert_self"
on public.profile_birthdates
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "profile_birthdates_update_self" on public.profile_birthdates;
create policy "profile_birthdates_update_self"
on public.profile_birthdates
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "profile_birthdates_delete_self" on public.profile_birthdates;
create policy "profile_birthdates_delete_self"
on public.profile_birthdates
for delete
to authenticated
using (user_id = auth.uid());
