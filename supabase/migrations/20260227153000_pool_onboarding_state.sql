alter table public.profiles
  add column if not exists primary_pool text;

alter table public.profiles
  add column if not exists pool_onboarding jsonb not null default '{
    "common": {"photos": false, "campus": false, "complete": false},
    "A": {"curriculars": false, "prompts": false, "complete": false},
    "B": {"prompts": false, "subjects": false, "cadence": false, "complete": false}
  }'::jsonb;

alter table public.profiles
  drop constraint if exists profiles_primary_pool_check;

alter table public.profiles
  add constraint profiles_primary_pool_check
  check (primary_pool is null or primary_pool in ('A', 'B'));

update public.profiles
set primary_pool = case
  when lower(coalesce(looking_for, '')) like '%study%' then 'B'
  when coalesce(looking_for, '') <> '' then 'A'
  else primary_pool
end
where primary_pool is null;

update public.profiles
set pool_onboarding =
  jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(
              jsonb_set(
                coalesce(pool_onboarding, '{}'::jsonb),
                '{common,photos}',
                to_jsonb((coalesce(array_length(photos, 1), 0) > 0)),
                true
              ),
              '{common,campus}',
              to_jsonb((coalesce(year, '') <> '' and coalesce(department, '') <> '' and coalesce(hostel, '') <> '')),
              true
            ),
            '{common,complete}',
            to_jsonb((coalesce(array_length(photos, 1), 0) > 0 and coalesce(year, '') <> '' and coalesce(department, '') <> '' and coalesce(hostel, '') <> '')),
            true
          ),
          '{A,curriculars}',
          to_jsonb((coalesce(array_length(clubs, 1), 0) > 0 or coalesce(array_length(interests, 1), 0) > 0)),
          true
        ),
        '{A,prompts}',
        to_jsonb((coalesce(jsonb_array_length(prompt_responses), 0) >= 3 and lower(coalesce(looking_for, '')) not like '%study%')),
        true
      ),
      '{B,prompts}',
      to_jsonb((coalesce(jsonb_array_length(prompt_responses), 0) >= 3 and lower(coalesce(looking_for, '')) like '%study%')),
      true
    ),
    '{B,subjects}',
    to_jsonb((coalesce(array_length(interests, 1), 0) >= 1 and lower(coalesce(looking_for, '')) like '%study%')),
    true
  );

update public.profiles
set pool_onboarding =
  jsonb_set(
    jsonb_set(
      jsonb_set(
        pool_onboarding,
        '{A,complete}',
        to_jsonb(
          coalesce((pool_onboarding->'A'->>'curriculars')::boolean, false)
          and coalesce((pool_onboarding->'A'->>'prompts')::boolean, false)
        ),
        true
      ),
      '{B,cadence}',
      to_jsonb(
        coalesce((pool_onboarding->'B'->>'cadence')::boolean, false)
        or (
          lower(coalesce(looking_for, '')) like '%study%'
          and coalesce(onboarding_completed, false)
        )
      ),
      true
    ),
    '{B,complete}',
    to_jsonb(
      (
        coalesce((pool_onboarding->'B'->>'prompts')::boolean, false)
        and coalesce((pool_onboarding->'B'->>'subjects')::boolean, false)
        and (
          coalesce((pool_onboarding->'B'->>'cadence')::boolean, false)
          or (lower(coalesce(looking_for, '')) like '%study%' and coalesce(onboarding_completed, false))
        )
      )
      or (
        lower(coalesce(looking_for, '')) like '%study%'
        and coalesce(onboarding_completed, false)
      )
    ),
    true
  );
