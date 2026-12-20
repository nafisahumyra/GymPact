-- Use the existing Journey entry primary key as the request identity. Older
-- clients, including the single-attempt editor, keep using the six-arg RPC.
create function public.record_monthly_numeric_progress(
  p_monthly_pact_id uuid, p_user_id uuid, p_checkin_date date,
  p_reported_progress numeric, p_body text, p_note text, p_request_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  pact public.monthly_pacts%rowtype;
  commitment public.monthly_pact_commitments%rowtype;
  prior public.monthly_pact_checkins%rowtype;
begin
  select * into pact from public.monthly_pacts where id = p_monthly_pact_id for share;
  if not found or p_user_id not in (pact.created_by, pact.recipient_id) then
    raise exception 'Only the goal owner can update this progress.' using errcode = '22023';
  end if;

  -- Serialize progress writes for the same participant, including concurrent
  -- retries, without locking the other participant's commitment.
  select * into commitment from public.monthly_pact_commitments
  where monthly_pact_id = p_monthly_pact_id and user_id = p_user_id for update;
  if not found or commitment.goal_type <> 'cumulative' or commitment.tracking_mode <> 'track' then
    raise exception 'Numeric tracking is not available for this goal.' using errcode = '22023';
  end if;
  if p_request_id is null then
    raise exception 'Progress updates need a request ID.' using errcode = '22023';
  end if;
  select * into prior from public.monthly_pact_checkins where id = p_request_id;
  if found then
    if prior.monthly_pact_id = p_monthly_pact_id and prior.user_id = p_user_id
      and prior.entry_kind = 'progress' and prior.reported_progress = p_reported_progress
      and prior.note is not distinct from nullif(p_note,'') then
      return;
    end if;
    raise exception 'That progress request has already been used.' using errcode = '23505';
  end if;

  if pact.status <> 'active' or commitment.completed_at is not null or p_checkin_date < pact.month_start
    or p_checkin_date >= (pact.month_start + interval '1 month')::date
    or commitment.target is null or commitment.target <= 0 or coalesce(commitment.unit,'') = '' then
    raise exception 'Progress updates are available only for active goals.' using errcode = '22023';
  end if;
  if p_reported_progress is null or p_reported_progress in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric)
    or p_reported_progress < 0
    or (p_reported_progress > commitment.target and p_reported_progress is distinct from commitment.reported_progress) then
    raise exception 'Enter a progress value from zero to the target.' using errcode = '22023';
  end if;

  update public.monthly_pact_commitments set reported_progress = p_reported_progress
  where monthly_pact_id = p_monthly_pact_id and user_id = p_user_id;
  insert into public.monthly_pact_checkins (
    id, monthly_pact_id, user_id, checkin_date, body, note, entry_kind, reported_progress
  ) values (
    p_request_id, p_monthly_pact_id, p_user_id, p_checkin_date, p_body, nullif(p_note,''), 'progress', p_reported_progress
  );
end;
$$;

revoke all on function public.record_monthly_numeric_progress(uuid, uuid, date, numeric, text, text, uuid) from public, anon, authenticated;
grant execute on function public.record_monthly_numeric_progress(uuid, uuid, date, numeric, text, text, uuid) to service_role;
