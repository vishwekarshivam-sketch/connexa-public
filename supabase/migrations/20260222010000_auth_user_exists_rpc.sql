create or replace function public.auth_user_exists(email_to_check text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return exists (
    select 1
    from auth.users
    where lower(email) = lower(email_to_check)
  );
end;
$$;

revoke all on function public.auth_user_exists(text) from public;
grant execute on function public.auth_user_exists(text) to anon, authenticated, service_role;
