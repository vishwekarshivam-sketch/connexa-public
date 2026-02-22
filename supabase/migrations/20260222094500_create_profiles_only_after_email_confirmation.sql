create or replace function public.create_profile_for_confirmed_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Never create a profile for unverified users.
  if new.email_confirmed_at is null then
    return new;
  end if;

  insert into public.profiles (id, is_visible)
  values (new.id, true)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_create_profile_for_auth_user on auth.users;
create trigger trg_create_profile_for_auth_user
after insert on auth.users
for each row
execute function public.create_profile_for_confirmed_auth_user();

drop trigger if exists trg_create_profile_on_email_confirmed on auth.users;
create trigger trg_create_profile_on_email_confirmed
after update of email_confirmed_at on auth.users
for each row
when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function public.create_profile_for_confirmed_auth_user();

-- Clean up ghost profiles for users who never verified email.
delete from public.profiles p
using auth.users u
where p.id = u.id
  and u.email_confirmed_at is null;

-- Backfill in case any verified account is missing a profile.
insert into public.profiles (id, is_visible)
select u.id, true
from auth.users u
left join public.profiles p on p.id = u.id
where u.email_confirmed_at is not null
  and p.id is null;
