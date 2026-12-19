-- NULL identifies pre-redesign workouts. Do not infer or rewrite their
-- activities: their original muscle labels and measurements still count.
alter table public.workouts add column workout_activities jsonb
  check (workout_activities is null or jsonb_typeof(workout_activities) = 'array');
grant delete on public.workouts to service_role;

create or replace view public.activity_feed with (security_invoker = true) as
  select 'workout:' || w.id::text as id, 'workout'::text as activity_type,
    w.user_id, w.activity_name, w.muscles, w.measurements, w.duration_minutes,
    w.notes, w.photo_path, w.logged_at, w.data_environment,
    null::date as month_start, null::text as monthly_goal, u.display_name as athlete_name,
    w.workout_activities
  from public.workouts w join public.users u on u.id = w.user_id
  union all
  select 'monthly-completion:' || c.monthly_pact_id::text || ':' || c.user_id::text,
    'monthly_goal_completion'::text, c.user_id, null::text, null::text, '[]'::jsonb, null::integer,
    null::text, c.proof_path, c.completed_at, p.data_environment,
    p.month_start, c.goal, u.display_name, null::jsonb
  from public.monthly_pact_commitments c
  join public.monthly_pacts p on p.id = c.monthly_pact_id
  join public.users u on u.id = c.user_id
  where c.completed_at is not null and c.proof_path is not null;

-- Called only for historical rows; match the Edge Functions' legacy parser.
create function public.legacy_workout_activity_keys(muscles text)
returns text[] language plpgsql immutable set search_path = '' as $$
declare decoded jsonb;
begin
  if muscles is null then return array[]::text[]; end if;
  begin
    decoded := muscles::jsonb;
  exception when invalid_text_representation then
    return array(select lower(btrim(value)) from unnest(string_to_array(muscles, ',')) value);
  end;
  if jsonb_typeof(decoded) = 'array' then
    return array(select lower(btrim(value #>> '{}'))
      from jsonb_array_elements(decoded) value where jsonb_typeof(value) = 'string');
  end if;
  return array[lower(btrim(muscles))];
end;
$$;
revoke all on function public.legacy_workout_activity_keys(text) from public, anon, authenticated;

-- The existing deadline job previously did not score reps at all. Use the
-- same participant, environment, New York window, and requirement rules as
-- getPactRequirementProgress before freezing results. No completed row is rewritten.
create or replace function public.finalize_expired_gympact_pacts()
returns void language sql security definer set search_path = public as $$
  with expired as (
    select p.id, p.data_environment, p.start_date, p.end_date, p.active_at,
      greatest(p.active_at,p.start_date::timestamp at time zone 'America/New_York') as starts,
      (p.end_date + 1)::timestamp at time zone 'America/New_York' as ends,
      (p.active_at at time zone 'America/New_York')::date as active_day,
      exists(select 1 from public.pact_requirements r where r.pact_id=p.id and r.requirement_type='hiit') as has_hiit,
      exists(select 1 from public.pact_requirements r where r.pact_id=p.id and r.requirement_type='pushups') as has_pushups,
      exists(select 1 from public.pact_requirements r where r.pact_id=p.id and r.requirement_type='pullups') as has_pullups
    from public.pacts p
    where p.status='active' and p.active_at is not null
      and now() >= (p.end_date + 1)::timestamp at time zone 'America/New_York'
  ), participant_scores as (
    select p.id as pact_id, pp.user_id, coalesce(scores.workout_count,0) as workout_count,
      coalesce(scores.progress,'{}'::jsonb) as progress, coalesce(scores.is_complete,true) as is_complete
    from expired p join public.pact_participants pp on pp.pact_id=p.id
    cross join lateral (
      with workouts_in_window as (
        select w.measurements,w.workout_activities,(w.logged_at at time zone 'America/New_York')::date as local_day,
          case when w.workout_activities is null then public.legacy_workout_activity_keys(w.muscles)
            else array(select a->>'id' from jsonb_array_elements(w.workout_activities) a) end as activity_keys
        from public.workouts w
        where w.user_id=pp.user_id and w.data_environment=p.data_environment
          and w.logged_at>=p.starts and w.logged_at<p.ends
      ), workout_totals as (
        select count(*) filter (where not (p.has_hiit and 'hiit'=any(w.activity_keys))
          and not (p.has_pushups and 'pushups'=any(w.activity_keys))
          and not (p.has_pullups and 'pullups'=any(w.activity_keys))) as workouts,
          count(*) filter (where 'hiit'=any(w.activity_keys)) as hiit,
          coalesce(sum(m.pushups),0) as pushups, coalesce(sum(m.pullups),0) as pullups
        from workouts_in_window w cross join lateral (
          select sum(reps) filter (where exercise='pushups') as pushups,
            sum(reps) filter (where exercise='pullups') as pullups
          from (values ('pushups'),('pullups')) kinds(exercise)
          cross join lateral (
            select case
              when jsonb_typeof(m->'amount') <> 'number' then 0
              when w.workout_activities is null and m->>'unit'='reps' then greatest((m->>'amount')::numeric,0)
              when w.workout_activities is not null and m->>'activityId'=exercise and m->>'unit'='reps' then (m->>'amount')::numeric
              when w.workout_activities is not null and m->>'activityId'=exercise and m->>'unit'='sets_reps'
                and jsonb_typeof(m->'repsPerSet')='number' then (m->>'amount')::numeric * (m->>'repsPerSet')::numeric
              else 0 end as reps
            from jsonb_array_elements(coalesce(w.measurements,'[]'::jsonb)) m
            where exercise=any(w.activity_keys)
          ) rows
        ) m
      ), direct_reps as (
        select coalesce(sum(l.reps) filter (where l.exercise_name='Pushups'),0) as pushups,
          coalesce(sum(l.reps) filter (where l.exercise_name='Pullups'),0) as pullups
        from public.exercise_set_logs l where l.user_id=pp.user_id and l.data_environment=p.data_environment
          and l.logged_at>=p.starts and l.logged_at<p.ends and l.exercise_name in ('Pushups','Pullups')
      ), explicit_steps as (
        select d.local_date,d.steps from public.daily_step_totals d
        where d.pact_id=p.id and d.user_id=pp.user_id and d.data_environment=p.data_environment
          and d.local_date between p.start_date and p.end_date
          and (d.local_date>=greatest(p.active_day,p.end_date-6)
            or d.local_date::timestamp at time zone 'America/New_York'>=p.starts)
      ), step_sources as (
        select local_date,steps::numeric from explicit_steps
        union all
        select (l.logged_at at time zone 'America/New_York')::date,l.steps::numeric
        from public.weekly_step_logs l where l.pact_id=p.id and l.user_id=pp.user_id
          and l.logged_at>=p.starts and l.logged_at<p.ends
          and not exists (select 1 from explicit_steps d where d.local_date=(l.logged_at at time zone 'America/New_York')::date)
        union all
        select w.local_day,greatest((m->>'amount')::numeric,0)
        from workouts_in_window w cross join lateral jsonb_array_elements(coalesce(w.measurements,'[]'::jsonb)) m
        where m->>'unit'='steps' and jsonb_typeof(m->'amount')='number'
          and not exists (select 1 from explicit_steps d where d.local_date=w.local_day)
      ), requirement_scores as (
        select r.progress_key,r.requirement_type,r.target_amount,case r.requirement_type
          when 'workouts' then w.workouts when 'hiit' then w.hiit
          when 'pushups' then w.pushups+l.pushups when 'pullups' then w.pullups+l.pullups
          when 'steps' then coalesce((select sum(steps) from step_sources),0)
          when 'custom' then coalesce((select g.amount from public.weekly_custom_goal_progress g
            where g.pact_id=p.id and g.requirement_id=r.id and g.user_id=pp.user_id and g.data_environment=p.data_environment),0)
          else 0 end as actual
        from public.pact_requirements r cross join workout_totals w cross join direct_reps l where r.pact_id=p.id
      )
      select jsonb_object_agg(progress_key,jsonb_build_object('completed',least(actual,target_amount),'target',target_amount)) as progress,
        bool_and(actual>=target_amount) as is_complete,
        max(least(actual,target_amount)) filter (where requirement_type='workouts') as workout_count
      from requirement_scores
    ) scores
  ), pact_scores as (
    select pact_id, count(*) filter (where is_complete) as successful_participant_count,
      (array_agg(user_id) filter (where is_complete))[1] as successful_user_id,
      jsonb_object_agg(user_id::text,workout_count) as final_workout_counts,
      jsonb_object_agg(user_id::text,progress) as final_requirement_progress
    from participant_scores group by pact_id having count(*)=2
  )
  update public.pacts p set status='completed',
    final_result=case when scores.successful_participant_count=2 then 'both_completed' when scores.successful_participant_count=1 then 'winner' else 'both_failed' end,
    final_workout_counts=scores.final_workout_counts, final_requirement_progress=scores.final_requirement_progress,
    winner_id=case when scores.successful_participant_count=1 then scores.successful_user_id else null end, completed_at=now()
  from pact_scores scores where p.id=scores.pact_id and p.status='active';
$$;
