alter table public.pact_requirements
  add column custom_tracking_method text,
  add column daily_amount numeric,
  add column daily_unit text,
  add constraint pact_requirements_custom_method_check check (
    (custom_tracking_method is null and daily_amount is null and daily_unit is null)
    or (requirement_type = 'custom' and custom_tracking_method is not null and (
      (custom_tracking_method = 'weekly' and daily_amount is null and daily_unit is null)
      or (custom_tracking_method = 'daily' and unit is not distinct from 'days'
          and daily_amount is not null and daily_amount > 0 and daily_amount < 'Infinity'::numeric
          and daily_unit is not null and char_length(btrim(daily_unit)) between 1 and 24
          and target_amount = trunc(target_amount) and target_amount between 1 and 7)
    ))
  );

create table public.weekly_custom_goal_days (
  pact_id uuid not null references public.pacts(id) on delete cascade,
  requirement_id uuid not null references public.pact_requirements(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  data_environment text not null check (data_environment in ('production', 'dev')),
  local_date date not null,
  primary key (pact_id, requirement_id, user_id, data_environment, local_date)
);
alter table public.weekly_custom_goal_days enable row level security;
grant select, insert, delete on public.weekly_custom_goal_days to service_role;

create or replace view public.weekly_custom_goal_progress with (security_invoker = true) as
  select pact_id, requirement_id, user_id, data_environment, amount
    from public.weekly_custom_goal_totals
  union all
  select entry.pact_id, entry.requirement_id, entry.user_id, entry.data_environment, sum(entry.amount)
    from public.weekly_requirement_entries entry
    where not exists (
      select 1 from public.weekly_custom_goal_totals total
      where (total.pact_id, total.data_environment, total.requirement_id, total.user_id) =
            (entry.pact_id, entry.data_environment, entry.requirement_id, entry.user_id)
    )
    group by entry.pact_id, entry.requirement_id, entry.user_id, entry.data_environment
  union all
  select pact_id, requirement_id, user_id, data_environment, count(*)::numeric
    from public.weekly_custom_goal_days
    group by pact_id, requirement_id, user_id, data_environment;

-- Preserve the existing proposal transaction and add the metadata in the same
-- transaction, keyed by the existing requirement position, not by name.
create function public.create_gympact_pact_with_custom_methods(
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
        daily_unit = nullif(btrim(item.value->>'dailyUnit'), '')
    from jsonb_array_elements(p_requirements) with ordinality as item(value, ordinal)
    where req.pact_id = proposal.id and req.position = item.ordinal - 1 and req.requirement_type = 'custom';
  return proposal;
end;
$$;
revoke all on function public.create_gympact_pact_with_custom_methods(uuid,text,text,text,date,date,uuid[],jsonb,text,text) from public, anon, authenticated;
grant execute on function public.create_gympact_pact_with_custom_methods(uuid,text,text,text,date,date,uuid[],jsonb,text,text) to service_role;

create function public.update_weekly_custom_tracking(
  p_pact_id uuid, p_requirement_id uuid, p_user_id uuid, p_environment text, p_action text,
  p_date date, p_amount numeric, p_entry_id uuid
) returns boolean language plpgsql set search_path = public as $$
declare
  goal_method text;
  first_day date;
  last_day date;
begin
  select requirement.custom_tracking_method,
         greatest(pact.start_date, pact.end_date - 6, (pact.active_at at time zone 'America/New_York')::date),
         least(pact.end_date, (now() at time zone 'America/New_York')::date)
  into goal_method, first_day, last_day
  from public.pacts pact
  join public.pact_requirements requirement on requirement.pact_id = pact.id and requirement.id = p_requirement_id
  where pact.id = p_pact_id and pact.data_environment = p_environment and pact.timeframe = 'week'
    and pact.status = 'active' and pact.active_at <= now()
    and now() < ((pact.end_date + 1)::timestamp at time zone 'America/New_York')
    and exists (select 1 from public.pact_participants member where member.pact_id = pact.id and member.user_id = p_user_id)
  for update of pact;
  if not found or goal_method is null then return false; end if;

  if p_action in ('mark', 'undo', 'add-progress')
      and (p_date is null or p_date < first_day or p_date > last_day) then return false; end if;
  if goal_method = 'daily' and p_action = 'mark' then
    insert into public.weekly_custom_goal_days (pact_id, requirement_id, user_id, data_environment, local_date)
      values (p_pact_id, p_requirement_id, p_user_id, p_environment, p_date) on conflict do nothing;
  elsif goal_method = 'daily' and p_action = 'undo' then
    delete from public.weekly_custom_goal_days
      where (pact_id, requirement_id, user_id, data_environment, local_date) = (p_pact_id, p_requirement_id, p_user_id, p_environment, p_date);
  elsif goal_method = 'weekly' and p_action = 'add-progress' and p_amount > 0 and p_amount < 'Infinity'::numeric then
    insert into public.weekly_requirement_entries (pact_id, requirement_id, user_id, data_environment, local_date, amount)
      values (p_pact_id, p_requirement_id, p_user_id, p_environment, p_date, p_amount);
  elsif goal_method = 'weekly' and p_action = 'update-progress' and p_amount > 0 and p_amount < 'Infinity'::numeric then
    update public.weekly_requirement_entries set amount = p_amount, updated_at = now()
      where (id, pact_id, requirement_id, user_id, data_environment) = (p_entry_id, p_pact_id, p_requirement_id, p_user_id, p_environment);
    if not found then return false; end if;
  elsif goal_method = 'weekly' and p_action = 'delete-progress' then
    delete from public.weekly_requirement_entries
      where (id, pact_id, requirement_id, user_id, data_environment) = (p_entry_id, p_pact_id, p_requirement_id, p_user_id, p_environment);
    if not found then return false; end if;
  else return false;
  end if;
  return true;
end;
$$;
revoke all on function public.update_weekly_custom_tracking(uuid,uuid,uuid,text,text,date,numeric,uuid) from public, anon, authenticated;
grant execute on function public.update_weekly_custom_tracking(uuid,uuid,uuid,text,text,date,numeric,uuid) to service_role;
