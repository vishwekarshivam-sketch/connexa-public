-- Detect-only diagnostics for pool/profile consistency.
-- No mutations; safe to run in production read-only sessions.

with derived as (
  select
    p.id,
    p.primary_pool,
    p.looking_for,
    coalesce((p.pool_onboarding->'A'->>'complete')::boolean, false) as a_complete,
    coalesce((p.pool_onboarding->'B'->>'complete')::boolean, false) as b_complete,
    p.onboarding_completed,
    case
      when lower(coalesce(p.looking_for, '')) like '%study%' then 'B'
      when coalesce(p.looking_for, '') <> '' then 'A'
      else null
    end as inferred_pool
  from public.profiles p
)
select
  id,
  primary_pool,
  looking_for,
  inferred_pool,
  a_complete,
  b_complete,
  onboarding_completed,
  case
    when primary_pool is not null and inferred_pool is not null and primary_pool <> inferred_pool then 'PRIMARY_LOOKING_FOR_MISMATCH'
    when primary_pool = 'A' and b_complete and not a_complete then 'PRIMARY_A_B_COMPLETE_ONLY'
    when primary_pool = 'B' and a_complete and not b_complete then 'PRIMARY_B_A_COMPLETE_ONLY'
    when onboarding_completed and not (a_complete or b_complete) then 'ONBOARDING_TRUE_NO_POOL_COMPLETE'
    else null
  end as mismatch_reason
from derived
where
  (primary_pool is not null and inferred_pool is not null and primary_pool <> inferred_pool)
  or (primary_pool = 'A' and b_complete and not a_complete)
  or (primary_pool = 'B' and a_complete and not b_complete)
  or (onboarding_completed and not (a_complete or b_complete))
order by mismatch_reason, id;
