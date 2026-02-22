create extension if not exists pg_cron;

create or replace function public.cleanup_unverified_auth_users_older_than_24h()
returns integer
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  deleted_count integer := 0;
begin
  with removed as (
    delete from auth.users u
    where u.email_confirmed_at is null
      and u.created_at < now() - interval '24 hours'
    returning 1
  )
  select count(*) into deleted_count from removed;

  return deleted_count;
end;
$$;

do $$
declare
  rec record;
begin
  for rec in
    select jobid
    from cron.job
    where jobname = 'connexa_cleanup_unverified_auth_users_hourly'
  loop
    perform cron.unschedule(rec.jobid);
  end loop;
end
$$;

-- Run hourly in UTC. Users are deleted only if still unverified after 24 hours.
select cron.schedule(
  'connexa_cleanup_unverified_auth_users_hourly',
  '7 * * * *',
  $$select public.cleanup_unverified_auth_users_older_than_24h();$$
);
