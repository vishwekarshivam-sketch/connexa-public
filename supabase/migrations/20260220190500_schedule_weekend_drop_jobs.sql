create extension if not exists pg_cron;

-- Ensure idempotency in repeated deploys.
do $$
declare
  rec record;
begin
  for rec in
    select jobid
    from cron.job
    where jobname in (
      'connexa_pool_a_drop_friday_9pm_ist',
      'connexa_pool_a_drop_saturday_9pm_ist'
    )
  loop
    perform cron.unschedule(rec.jobid);
  end loop;
end
$$;

-- 9:00 PM Asia/Kolkata = 15:30 UTC.
select cron.schedule(
  'connexa_pool_a_drop_friday_9pm_ist',
  '30 15 * * 5',
  $$select public.run_due_match_drops();$$
);

select cron.schedule(
  'connexa_pool_a_drop_saturday_9pm_ist',
  '30 15 * * 6',
  $$select public.run_due_match_drops();$$
);
