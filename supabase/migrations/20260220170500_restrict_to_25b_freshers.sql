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

  if normalized_email = '' or normalized_email !~ '^25b[0-9]{4}@iitb\.ac\.in$' then
    raise exception 'Only freshers with email format 25Bxxxx@iitb.ac.in are allowed';
  end if;

  new.email := normalized_email;
  return new;
end;
$$;
