-- Extend Tea interactions: eclipse, know, and resonance reactions

create table if not exists public.tea_eclipses (
  post_id uuid not null references public.tea_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index if not exists tea_eclipses_post_created_idx
  on public.tea_eclipses (post_id, created_at desc);

alter table public.tea_eclipses enable row level security;

drop policy if exists "tea_eclipses_select_authenticated" on public.tea_eclipses;
create policy "tea_eclipses_select_authenticated"
on public.tea_eclipses for select
to authenticated
using (true);

drop policy if exists "tea_eclipses_insert_own" on public.tea_eclipses;
create policy "tea_eclipses_insert_own"
on public.tea_eclipses for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "tea_eclipses_delete_own" on public.tea_eclipses;
create policy "tea_eclipses_delete_own"
on public.tea_eclipses for delete
to authenticated
using (user_id = auth.uid());

create table if not exists public.tea_knows (
  post_id uuid not null references public.tea_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index if not exists tea_knows_post_created_idx
  on public.tea_knows (post_id, created_at desc);

alter table public.tea_knows enable row level security;

drop policy if exists "tea_knows_select_authenticated" on public.tea_knows;
create policy "tea_knows_select_authenticated"
on public.tea_knows for select
to authenticated
using (true);

drop policy if exists "tea_knows_insert_own" on public.tea_knows;
create policy "tea_knows_insert_own"
on public.tea_knows for insert
to authenticated
with check (user_id = auth.uid());

create table if not exists public.tea_resonance_votes (
  post_id uuid not null references public.tea_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  tone text not null check (tone in ('gold', 'aqua', 'rose', 'lavender', 'sage')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index if not exists tea_resonance_votes_post_tone_idx
  on public.tea_resonance_votes (post_id, tone, updated_at desc);

drop trigger if exists trg_tea_resonance_votes_set_updated_at on public.tea_resonance_votes;
create trigger trg_tea_resonance_votes_set_updated_at
before update on public.tea_resonance_votes
for each row
execute function public.set_updated_at();

alter table public.tea_resonance_votes enable row level security;

drop policy if exists "tea_resonance_votes_select_authenticated" on public.tea_resonance_votes;
create policy "tea_resonance_votes_select_authenticated"
on public.tea_resonance_votes for select
to authenticated
using (true);

drop policy if exists "tea_resonance_votes_insert_own" on public.tea_resonance_votes;
create policy "tea_resonance_votes_insert_own"
on public.tea_resonance_votes for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "tea_resonance_votes_update_own" on public.tea_resonance_votes;
create policy "tea_resonance_votes_update_own"
on public.tea_resonance_votes for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());
