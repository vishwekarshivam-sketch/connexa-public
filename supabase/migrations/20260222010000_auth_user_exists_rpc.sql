create or replace function public.auth_user_exists(email_to_check text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  return exists (
    select 1
    from auth.users
    where email = email_to_check
  );
end;
$$;
