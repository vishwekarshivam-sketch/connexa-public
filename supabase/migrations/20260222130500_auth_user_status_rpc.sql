create or replace function public.auth_user_status(email_to_check text)
returns table(user_exists boolean, email_confirmed boolean)
language sql
stable
security definer
set search_path = public
as $$
  with candidate as (
    select u.email_confirmed_at
    from auth.users u
    where lower(u.email) = lower(email_to_check)
    order by u.created_at desc
    limit 1
  )
  select
    exists(select 1 from candidate) as user_exists,
    coalesce((select email_confirmed_at is not null from candidate), false) as email_confirmed;
$$;

revoke all on function public.auth_user_status(text) from public;
grant execute on function public.auth_user_status(text) to anon, authenticated, service_role;
