-- Store one current total per person and custom requirement. Existing dated
-- records remain as a read-only fallback until a person sets their total.
create table public.weekly_custom_goal_totals (
  pact_id uuid not null references public.pacts(id) on delete cascade,
  requirement_id uuid not null references public.pact_requirements(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  data_environment text not null check (data_environment in ('production', 'dev')),
  amount numeric not null check (amount >= 0 and amount < 'Infinity'::numeric),
  updated_at timestamptz not null default now(),
  primary key (pact_id, data_environment, requirement_id, user_id)
);

alter table public.weekly_custom_goal_totals enable row level security;
grant select, insert, update on public.weekly_custom_goal_totals to service_role;

create view public.weekly_custom_goal_progress with (security_invoker = true) as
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
    group by entry.pact_id, entry.requirement_id, entry.user_id, entry.data_environment;

revoke all on public.weekly_custom_goal_progress from public, anon, authenticated;
grant select on public.weekly_custom_goal_progress to service_role;

create function public.set_weekly_custom_goal_total(
  p_pact_id uuid, p_requirement_id uuid, p_user_id uuid, p_environment text, p_amount numeric
) returns boolean language plpgsql set search_path = public as $$
begin
  perform 1 from public.pacts pact
    where pact.id = p_pact_id and pact.data_environment = p_environment
      and pact.timeframe = 'week' and pact.status = 'active'
      and pact.active_at is not null
      and now() >= greatest(pact.active_at, pact.start_date::timestamp at time zone 'America/New_York')
      and now() < ((pact.end_date + 1)::timestamp at time zone 'America/New_York')
      and exists (select 1 from public.pact_participants member where member.pact_id = pact.id and member.user_id = p_user_id)
      and exists (select 1 from public.pact_requirements requirement where requirement.pact_id = pact.id and requirement.id = p_requirement_id and requirement.requirement_type = 'custom')
    for update of pact;
  if not found then return false; end if;

  insert into public.weekly_custom_goal_totals (pact_id, requirement_id, user_id, data_environment, amount)
    values (p_pact_id, p_requirement_id, p_user_id, p_environment, p_amount)
    on conflict (pact_id, data_environment, requirement_id, user_id)
    do update set amount = excluded.amount, updated_at = now();
  return true;
end;
$$;

revoke all on function public.set_weekly_custom_goal_total(uuid, uuid, uuid, text, numeric) from public, anon, authenticated;
grant execute on function public.set_weekly_custom_goal_total(uuid, uuid, uuid, text, numeric) to service_role;
