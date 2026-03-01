-- Migration: 20260302000001_check_weekend_drop_jobs_rpc
-- Creates a security-definer RPC for post-deploy weekend drop job health checks.
-- Grants execute only to service_role; not exposed to anon/authenticated.

create or replace function check_weekend_drop_jobs()
returns jsonb
language plpgsql
security definer
set search_path = cron, public
as $$
declare
  jobs_to_check text[] := array[
    'connexa_pool_a_drop_friday_9pm_ist',
    'connexa_pool_a_drop_saturday_9pm_ist'
  ];
  job_name      text;
  result        jsonb := '[]'::jsonb;
  job_exists    boolean;
  last_run_rec  record;
begin
  foreach job_name in array jobs_to_check loop
    select exists(
      select 1 from cron.job where jobname = job_name
    ) into job_exists;

    if job_exists then
      select
        status,
        start_time
      into last_run_rec
      from cron.job_run_details jrd
      join cron.job j on j.jobid = jrd.jobid
      where j.jobname = job_name
      order by jrd.start_time desc
      limit 1;

      if found then
        result := result || jsonb_build_object(
          'job',         job_name,
          'exists',      true,
          'last_status', last_run_rec.status,
          'last_run',    last_run_rec.start_time
        );
      else
        result := result || jsonb_build_object(
          'job',         job_name,
          'exists',      true,
          'last_status', null,
          'last_run',    null
        );
      end if;
    else
      result := result || jsonb_build_object(
        'job',         job_name,
        'exists',      false,
        'last_status', null,
        'last_run',    null
      );
    end if;
  end loop;

  return result;
end;
$$;

-- Revoke from public and anon, grant only to service_role
revoke all on function check_weekend_drop_jobs() from public;
revoke execute on function check_weekend_drop_jobs() from anon, authenticated;
grant execute on function check_weekend_drop_jobs() to service_role;
