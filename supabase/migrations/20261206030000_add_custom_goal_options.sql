-- Keep existing tracking and results. An absent definition is represented by two
-- NULLs, and existing goals have not explicitly opted into Today pacing.
alter table public.pact_requirements
  add column show_daily_pace boolean not null default false,
  drop constraint pact_requirements_custom_method_check,
  add constraint pact_requirements_custom_method_check check (
    (custom_tracking_method is null and daily_amount is null and daily_unit is null)
    or (requirement_type = 'custom' and custom_tracking_method is not null and (
      (custom_tracking_method = 'weekly' and daily_amount is null and daily_unit is null)
      or (custom_tracking_method = 'daily' and unit is not distinct from 'days'
          and target_amount = trunc(target_amount) and target_amount between 1 and 7
          and ((daily_amount is null and daily_unit is null)
            or (daily_amount is not null and daily_amount > 0 and daily_amount < 'Infinity'::numeric
              and daily_unit is not null and char_length(btrim(daily_unit)) between 1 and 24)))
    ))
  ),
  add constraint pact_requirements_daily_pace_check check (
    not show_daily_pace or (requirement_type = 'custom' and custom_tracking_method is not distinct from 'weekly')
  );

create or replace function public.create_gympact_pact_with_custom_methods(
  p_created_by uuid, p_timeframe text, p_wager_type text, p_wager_description text,
  p_start_date date, p_end_date date, p_participant_ids uuid[], p_requirements jsonb,
  p_data_environment text, p_creator_initials text
) returns public.pacts language plpgsql set search_path = public as $$
declare
  proposal public.pacts;
  eligible_days integer := greatest(0, p_end_date - greatest(p_start_date, p_end_date - 6, (now() at time zone 'America/New_York')::date) + 1);
begin
  if exists (
    select 1 from jsonb_array_elements(p_requirements) item
    where item->>'trackingMethod' = 'daily'
      and (p_timeframe <> 'week' or (item->>'targetAmount')::numeric > eligible_days)
  ) then raise exception 'A daily goal exceeds the available pact days.'; end if;
  proposal := public.create_gympact_pact_with_requirements_in_environment(
    p_created_by, p_timeframe, p_wager_type, p_wager_description, p_start_date, p_end_date,
    p_participant_ids, p_requirements, p_data_environment, p_creator_initials
  );
  update public.pact_requirements req
    set custom_tracking_method = item.value->>'trackingMethod',
        daily_amount = (item.value->>'dailyAmount')::numeric,
        daily_unit = nullif(btrim(item.value->>'dailyUnit'), ''),
        show_daily_pace = coalesce((item.value->>'showDailyPace')::boolean, false)
    from jsonb_array_elements(p_requirements) with ordinality as item(value, ordinal)
    where req.pact_id = proposal.id and req.position = item.ordinal - 1 and req.requirement_type = 'custom';
  return proposal;
end;
$$;
