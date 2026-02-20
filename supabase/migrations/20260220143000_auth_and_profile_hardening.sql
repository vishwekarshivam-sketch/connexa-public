alter table public.profiles
  add column if not exists onboarding_completed boolean not null default false;

create or replace function public.enforce_iitb_email()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  normalized_email text;
begin
  normalized_email := lower(coalesce(new.email, ''));

  if normalized_email = '' or normalized_email !~ '^[a-z0-9._%+\-]+@iitb\.ac\.in$' then
    raise exception 'Only @iitb.ac.in email addresses are allowed';
  end if;

  new.email := normalized_email;
  return new;
end;
$$;

create or replace function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, is_visible)
  values (new.id, true)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_enforce_iitb_email_insert on auth.users;
create trigger trg_enforce_iitb_email_insert
before insert on auth.users
for each row
execute function public.enforce_iitb_email();

drop trigger if exists trg_enforce_iitb_email_update on auth.users;
create trigger trg_enforce_iitb_email_update
before update of email on auth.users
for each row
execute function public.enforce_iitb_email();

drop trigger if exists trg_create_profile_for_auth_user on auth.users;
create trigger trg_create_profile_for_auth_user
after insert on auth.users
for each row
execute function public.create_profile_for_auth_user();

insert into public.profiles (id, is_visible)
select u.id, true
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;

update public.profiles
set onboarding_completed = true
where onboarding_completed = false
  and coalesce(name, '') <> ''
  and coalesce(array_length(photos, 1), 0) >= 1
  and coalesce(department, '') <> ''
  and coalesce(year, '') <> ''
  and coalesce(looking_for, '') <> ''
  and coalesce(array_length(interests, 1), 0) >= 1
  and coalesce(jsonb_array_length(prompt_responses), 0) >= 3;
