do $$
declare
  v_target_id uuid;
begin
  select p.id
    into v_target_id
  from public.profiles p
  left join auth.users u on u.id = p.id
  where p.id::text ilike '25b3015%'
     or lower(split_part(coalesce(u.email, ''), '@', 1)) = '25b3015'
  limit 1;

  if v_target_id is null then
    raise notice 'No target profile matched prefix 25b3015; skipping dummy seed.';
    return;
  end if;

  with picked as (
    select p.id,
           row_number() over (order by p.created_at asc, p.id asc) as rn
    from public.profiles p
    where p.id <> v_target_id
    limit 5
  ),
  payload as (
    select p.id,
           p.rn,
           case p.rn
             when 1 then 'Aarav'
             when 2 then 'Meera'
             when 3 then 'Kabir'
             when 4 then 'Isha'
             else 'Rohan'
           end as name,
           case p.rn
             when 1 then 'Hostel 2'
             when 2 then 'Hostel 5'
             when 3 then 'Hostel 7'
             when 4 then 'Hostel 10'
             else 'Hostel 12'
           end as hostel,
           case p.rn
             when 1 then 'Y2'
             when 2 then 'Y3'
             when 3 then 'Y4'
             when 4 then 'Y2'
             else 'Y3'
           end as year,
           case p.rn
             when 1 then 'Btech'
             when 2 then 'BS'
             when 3 then 'Dual Degree'
             when 4 then 'MTech'
             else 'MSc'
           end as programme,
           case p.rn
             when 1 then 'CS & Eng.'
             when 2 then 'Electrical Engineering'
             when 3 then 'Mechanical Engineering'
             when 4 then 'Engineering Physics'
             else 'Economics'
           end as department,
           case p.rn
             when 1 then 'NSO'
             when 2 then 'NSS'
             when 3 then 'NCC'
             when 4 then 'Institute'
             else 'NSO'
           end as field_activity_type,
           case p.rn
             when 1 then 'Basketball'
             when 2 then 'Teaching'
             when 3 then 'Drill'
             when 4 then 'Tech Team'
             else 'Athletics'
           end as field_activity_sub,
           case p.rn
             when 1 then array['Coding Club','Robotics Club']
             when 2 then array['Literary Arts Club','Fine Arts Club']
             when 3 then array['IITB Racing','Tinkerers Lab']
             when 4 then array['Debating Society','Quiz Club']
             else array['Music Club','Dramatics Society']
           end as clubs,
           case p.rn
             when 1 then array['systems','ai','startups']
             when 2 then array['design','writing','cinema']
             when 3 then array['hardware','automotive','fitness']
             when 4 then array['physics','chess','research']
             else array['economics','policy','running']
           end as interests,
           case p.rn
             when 1 then array[
               'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=80',
               'https://images.unsplash.com/photo-1527980965255-d3b416303d12?auto=format&fit=crop&w=900&q=80',
               'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=900&q=80'
             ]
             when 2 then array[
               'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=900&q=80',
               'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=80',
               'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=900&q=80'
             ]
             when 3 then array[
               'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=80',
               'https://images.unsplash.com/photo-1521119989659-a83eee488004?auto=format&fit=crop&w=900&q=80',
               'https://images.unsplash.com/photo-1504257432389-52343af06ae3?auto=format&fit=crop&w=900&q=80'
             ]
             when 4 then array[
               'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80',
               'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=900&q=80',
               'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=900&q=80'
             ]
             else array[
               'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=80',
               'https://images.unsplash.com/photo-1547425260-76bcadfb4f2c?auto=format&fit=crop&w=900&q=80',
               'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=900&q=80'
             ]
           end as photos
    from picked p
  )
  update public.profiles pr
  set name = pl.name,
      hostel = pl.hostel,
      year = pl.year,
      programme = pl.programme,
      department = pl.department,
      field_activity_type = pl.field_activity_type,
      field_activity_sub = pl.field_activity_sub,
      clubs = pl.clubs,
      interests = pl.interests,
      photos = pl.photos,
      prompt_responses = jsonb_build_array(
        jsonb_build_object(
          'q_num', 1 + pl.rn,
          'pool_id', 'a',
          'pool_name', 'Self & Identity',
          'category', 'Self & Identity',
          'question', 'Which version of you do people misread the most?',
          'answer', format('Most people read me as calm, but my head is always sprinting. (%s)', pl.name)
        ),
        jsonb_build_object(
          'q_num', 6 + pl.rn,
          'pool_id', 'b',
          'pool_name', 'Ambition & Grind',
          'category', 'Ambition & Grind',
          'question', 'What does success look like at 30?',
          'answer', format('Impactful work, one close circle, and enough freedom to choose my pace. (%s)', pl.programme)
        ),
        jsonb_build_object(
          'q_num', 12 + pl.rn,
          'pool_id', 'd',
          'pool_name', 'Campus & Chaos',
          'category', 'Campus & Chaos',
          'question', 'What is the unspoken thing everyone at IIT feels?',
          'answer', format('Everyone is trying hard; only the masks are different. (%s)', pl.hostel)
        )
      ),
      onboarding_completed = true,
      is_visible = true
  from payload pl
  where pr.id = pl.id;

  insert into public.likes (from_user, to_user, pool)
  select p.id, v_target_id, 'A'::public.match_pool
  from (
    select id
    from public.profiles
    where id <> v_target_id
    order by created_at asc, id asc
    limit 5
  ) p
  on conflict (from_user, to_user, pool) do nothing;

  raise notice 'Seeded discover preview profiles and likes for target %', v_target_id;
end $$;
