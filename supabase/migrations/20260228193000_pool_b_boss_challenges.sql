create table if not exists public.pool_boss_challenges (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references public.study_pools(id) on delete cascade,
  title text not null,
  state text not null default 'active',
  target_points integer not null default 100,
  progress_points integer not null default 0,
  summoned_by uuid not null references auth.users(id) on delete cascade,
  summoned_at timestamptz not null default now(),
  expires_at timestamptz,
  defeated_at timestamptz,
  closed_at timestamptz,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pool_boss_challenges_title_len check (char_length(trim(title)) between 3 and 120),
  constraint pool_boss_challenges_state_check check (state in ('active', 'defeated', 'expired', 'archived')),
  constraint pool_boss_challenges_target_range check (target_points between 10 and 1000),
  constraint pool_boss_challenges_progress_bounds check (progress_points between 0 and target_points)
);

create unique index if not exists uq_pool_boss_challenges_active_per_pool
  on public.pool_boss_challenges (pool_id)
  where state = 'active';

create index if not exists idx_pool_boss_challenges_pool_created
  on public.pool_boss_challenges (pool_id, created_at desc);

drop trigger if exists trg_pool_boss_challenges_set_updated_at on public.pool_boss_challenges;
create trigger trg_pool_boss_challenges_set_updated_at
before update on public.pool_boss_challenges
for each row execute function public.set_updated_at();

alter table public.pool_boss_challenges enable row level security;

drop policy if exists "pool_boss_challenges_select_member" on public.pool_boss_challenges;
create policy "pool_boss_challenges_select_member"
on public.pool_boss_challenges
for select
using (public.pool_b_is_active_member(pool_id, auth.uid()));

drop policy if exists "pool_boss_challenges_insert_anchor" on public.pool_boss_challenges;
create policy "pool_boss_challenges_insert_anchor"
on public.pool_boss_challenges
for insert
with check (
  exists (
    select 1
    from public.pool_members m
    where m.pool_id = pool_boss_challenges.pool_id
      and m.user_id = auth.uid()
      and m.status = 'active'
      and m.role = 'anchor'
  )
);

drop policy if exists "pool_boss_challenges_update_member" on public.pool_boss_challenges;
create policy "pool_boss_challenges_update_member"
on public.pool_boss_challenges
for update
using (public.pool_b_is_active_member(pool_id, auth.uid()))
with check (public.pool_b_is_active_member(pool_id, auth.uid()));
