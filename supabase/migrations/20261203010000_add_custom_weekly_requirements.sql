-- A custom requirement remains a normal pact requirement.  Its immutable
-- progress key keeps results and dated entries stable even when its display
-- name or unit would otherwise collide with another custom requirement.
alter table public.pact_requirements
  alter column target_amount type numeric using target_amount::numeric,
  add column if not exists custom_name text,
  add column if not exists unit text,
  add column if not exists progress_key text;

update public.pact_requirements
set progress_key = requirement_type
where progress_key is null;

alter table public.pact_requirements
  alter column progress_key set not null,
  drop constraint if exists pact_requirements_unique_type,
  add constraint pact_requirements_progress_key_unique unique (pact_id, progress_key),
  add constraint pact_requirements_custom_metadata_check check (
    (requirement_type <> 'custom' and custom_name is null and unit is null)
    or (requirement_type = 'custom' and char_length(trim(coalesce(custom_name, ''))) > 0 and char_length(trim(coalesce(unit, ''))) > 0)
  );

create table public.weekly_requirement_entries (
  id uuid primary key default gen_random_uuid(),
  pact_id uuid not null references public.pacts(id) on delete cascade,
  requirement_id uuid not null references public.pact_requirements(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  local_date date not null,
  amount numeric not null check (amount > 0),
  note text,
  data_environment text not null default 'production' check (data_environment in ('production', 'dev')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index weekly_requirement_entries_progress_idx
  on public.weekly_requirement_entries (pact_id, requirement_id, user_id, local_date, created_at);

alter table public.weekly_requirement_entries enable row level security;
grant select, insert, update, delete on public.weekly_requirement_entries to service_role;

create or replace function public.create_gympact_pact_with_requirements_in_environment(
  p_created_by uuid, p_timeframe text, p_wager_type text, p_wager_description text,
  p_start_date date, p_end_date date, p_participant_ids uuid[], p_requirements jsonb,
  p_data_environment text
) returns public.pacts language plpgsql security definer set search_path = public as $$
declare
  participant_ids_sorted uuid[]; pair_key text; new_pact public.pacts; requirement jsonb;
  requirement_type_value text; requirement_target numeric; requirement_position integer := 0;
  requirement_name text; requirement_unit text; requirement_key text; legacy_target integer;
begin
  if p_data_environment not in ('production', 'dev') or jsonb_typeof(p_requirements) <> 'array' or jsonb_array_length(p_requirements) = 0 then raise exception 'Invalid Pact data.'; end if;
  if not exists (select 1 from jsonb_array_elements(p_requirements) item where lower(trim(item->>'type')) = 'workouts') then raise exception 'Workouts is required.'; end if;
  if exists (select 1 from jsonb_array_elements(p_requirements) item where lower(trim(item->>'type')) <> 'custom' group by lower(trim(item->>'type')) having count(*) > 1) then raise exception 'Duplicate Pact requirement.'; end if;
  select array_agg(distinct participant_id order by participant_id) into participant_ids_sorted from unnest(p_participant_ids) as participant_id;
  if coalesce(array_length(participant_ids_sorted, 1), 0) <> 2 or not p_created_by = any(participant_ids_sorted) or (select count(*) from public.users where id = any(participant_ids_sorted)) <> 2 then raise exception 'Invalid Pact participants.'; end if;
  select string_agg(participant_id::text, ':' order by participant_id) into pair_key from unnest(participant_ids_sorted) as participant_id;
  select (item->>'targetAmount')::integer into legacy_target from jsonb_array_elements(p_requirements) item where lower(trim(item->>'type') ) = 'workouts' limit 1;
  insert into public.pacts (created_by, goal_type, target_amount, timeframe, wager_type, wager_description, status, start_date, end_date, participant_pair_key, data_environment)
  values (p_created_by, 'workouts', legacy_target, p_timeframe, p_wager_type, p_wager_description, 'pending', p_start_date, p_end_date, pair_key, p_data_environment) returning * into new_pact;
  for requirement in select value from jsonb_array_elements(p_requirements) loop
    requirement_type_value := lower(trim(requirement->>'type')); requirement_target := (requirement->>'targetAmount')::numeric;
    requirement_name := nullif(trim(coalesce(requirement->>'customName', '')), '');
    requirement_unit := nullif(trim(coalesce(requirement->>'unit', '')), '');
    if requirement_type_value not in ('workouts', 'hiit', 'steps', 'pushups', 'pullups', 'custom') or requirement_target is null or requirement_target <= 0 then raise exception 'Invalid Pact requirement.'; end if;
    if requirement_type_value = 'custom' and (requirement_name is null or requirement_unit is null) then raise exception 'Custom requirements need a name and unit.'; end if;
    if requirement_type_value <> 'custom' and requirement_target <> trunc(requirement_target) then raise exception 'Built-in requirements use whole-number targets.'; end if;
    requirement_key := case when requirement_type_value = 'custom' then 'custom:' || gen_random_uuid()::text else requirement_type_value end;
    insert into public.pact_requirements (pact_id, requirement_type, target_amount, position, custom_name, unit, progress_key)
    values (new_pact.id, requirement_type_value, requirement_target, requirement_position, case when requirement_type_value = 'custom' then requirement_name end, case when requirement_type_value = 'custom' then requirement_unit end, requirement_key);
    requirement_position := requirement_position + 1;
  end loop;
  insert into public.pact_participants (pact_id, user_id) select new_pact.id, participant_id from unnest(participant_ids_sorted) as participant_id;
  return new_pact;
end;
$$;

-- The scheduler remains a deadline fallback.  Keep its custom requirement
-- scoring aligned with the shared Edge Function progress calculation.
create or replace function public.finalize_expired_gympact_pacts()
returns void language sql security definer set search_path = public as $$
  with participant_scores as (
    select p.id as pact_id, pp.user_id, totals.workout_count,
      requirement_scores.progress, requirement_scores.is_complete
    from public.pacts p
    join public.pact_participants pp on pp.pact_id = p.id
    cross join lateral (
      select count(distinct w.id)::integer as workout_count,
        count(distinct w.id) filter (where lower(coalesce(w.muscles, '')) like '%hiit%')::integer as hiit_count,
        coalesce(sum(case when measurement->>'unit' = 'steps' then (measurement->>'amount')::numeric else 0 end), 0) as steps_count
      from public.workouts w
      left join lateral jsonb_array_elements(coalesce(w.measurements, '[]'::jsonb)) measurement on true
      where w.user_id = pp.user_id and w.data_environment = p.data_environment
        and w.logged_at >= greatest(p.active_at, p.start_date::timestamp at time zone 'America/New_York')
        and w.logged_at < ((p.end_date + 1)::timestamp at time zone 'America/New_York')
    ) totals
    cross join lateral (
      select jsonb_object_agg(r.progress_key, jsonb_build_object(
        'completed', least(case r.requirement_type
          when 'workouts' then coalesce(totals.workout_count, 0)
          when 'hiit' then coalesce(totals.hiit_count, 0)
          when 'steps' then coalesce(totals.steps_count, 0)
          when 'custom' then coalesce((select sum(e.amount) from public.weekly_requirement_entries e where e.pact_id = p.id and e.requirement_id = r.id and e.user_id = pp.user_id and e.data_environment = p.data_environment), 0)
          else 0 end, r.target_amount), 'target', r.target_amount)) as progress,
        bool_and((case r.requirement_type
          when 'workouts' then coalesce(totals.workout_count, 0)
          when 'hiit' then coalesce(totals.hiit_count, 0)
          when 'steps' then coalesce(totals.steps_count, 0)
          when 'custom' then coalesce((select sum(e.amount) from public.weekly_requirement_entries e where e.pact_id = p.id and e.requirement_id = r.id and e.user_id = pp.user_id and e.data_environment = p.data_environment), 0)
          else 0 end) >= r.target_amount) as is_complete
      from public.pact_requirements r where r.pact_id = p.id
    ) requirement_scores
    where p.status = 'active' and p.active_at is not null
      and now() >= ((p.end_date + 1)::timestamp at time zone 'America/New_York')
  ), pact_scores as (
    select pact_id, count(*) filter (where is_complete) as successful_participant_count,
      (array_agg(user_id) filter (where is_complete))[1] as successful_user_id,
      jsonb_object_agg(user_id::text, workout_count) as final_workout_counts,
      jsonb_object_agg(user_id::text, progress) as final_requirement_progress
    from participant_scores group by pact_id
  )
  update public.pacts p set status = 'completed',
    final_result = case when scores.successful_participant_count = 2 then 'both_completed' when scores.successful_participant_count = 1 then 'winner' else 'both_failed' end,
    final_workout_counts = scores.final_workout_counts, final_requirement_progress = scores.final_requirement_progress,
    winner_id = case when scores.successful_participant_count = 1 then scores.successful_user_id else null end, completed_at = now()
  from pact_scores scores where p.id = scores.pact_id and p.status = 'active';
$$;
