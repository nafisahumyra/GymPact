-- Weekly proposals require both participants to sign. Keep the signatures on
-- the pact itself so the review state and activation remain one shared record.
alter table public.pacts
  add column if not exists creator_initials text,
  add column if not exists accepted_initials text,
  add column if not exists accepted_by uuid references public.users(id),
  add column if not exists accepted_at timestamptz;

create or replace function public.create_gympact_pact_with_requirements_in_environment(
  p_created_by uuid, p_timeframe text, p_wager_type text, p_wager_description text,
  p_start_date date, p_end_date date, p_participant_ids uuid[], p_requirements jsonb,
  p_data_environment text, p_creator_initials text
) returns public.pacts language plpgsql security definer set search_path = public as $$
declare
  participant_ids_sorted uuid[]; pair_key text; new_pact public.pacts; requirement jsonb;
  requirement_type_value text; requirement_target numeric; requirement_position integer := 0;
  requirement_name text; requirement_unit text; requirement_key text; legacy_target integer;
  normalized_initials text;
begin
  if p_data_environment not in ('production', 'dev') or jsonb_typeof(p_requirements) <> 'array' or jsonb_array_length(p_requirements) = 0 then raise exception 'Invalid Pact data.'; end if;
  normalized_initials := nullif(upper(trim(coalesce(p_creator_initials, ''))), '');
  if p_timeframe = 'week' and (normalized_initials is null or char_length(normalized_initials) > 6) then raise exception 'Weekly Pacts require creator initials.'; end if;
  if not exists (select 1 from jsonb_array_elements(p_requirements) item where lower(trim(item->>'type')) = 'workouts') then raise exception 'Workouts is required.'; end if;
  if exists (select 1 from jsonb_array_elements(p_requirements) item where lower(trim(item->>'type')) <> 'custom' group by lower(trim(item->>'type')) having count(*) > 1) then raise exception 'Duplicate Pact requirement.'; end if;
  select array_agg(distinct participant_id order by participant_id) into participant_ids_sorted from unnest(p_participant_ids) as participant_id;
  if coalesce(array_length(participant_ids_sorted, 1), 0) <> 2 or not p_created_by = any(participant_ids_sorted) or (select count(*) from public.users where id = any(participant_ids_sorted)) <> 2 then raise exception 'Invalid Pact participants.'; end if;
  select string_agg(participant_id::text, ':' order by participant_id) into pair_key from unnest(participant_ids_sorted) as participant_id;
  select (item->>'targetAmount')::integer into legacy_target from jsonb_array_elements(p_requirements) item where lower(trim(item->>'type') ) = 'workouts' limit 1;
  insert into public.pacts (created_by, creator_initials, goal_type, target_amount, timeframe, wager_type, wager_description, status, start_date, end_date, participant_pair_key, data_environment)
  values (p_created_by, normalized_initials, 'workouts', legacy_target, p_timeframe, p_wager_type, p_wager_description, 'pending', p_start_date, p_end_date, pair_key, p_data_environment) returning * into new_pact;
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

revoke all on function public.create_gympact_pact_with_requirements_in_environment(uuid, text, text, text, date, date, uuid[], jsonb, text, text)
  from public, anon, authenticated;
grant execute on function public.create_gympact_pact_with_requirements_in_environment(uuid, text, text, text, date, date, uuid[], jsonb, text, text)
  to service_role;
