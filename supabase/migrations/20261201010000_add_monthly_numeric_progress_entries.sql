-- Numeric Month Pact updates are structured Journey entries. Existing text
-- check-ins stay untouched and retain their original body-only shape.
alter table public.monthly_pact_checkins
  add column if not exists entry_kind text not null default 'checkin',
  add column if not exists reported_progress numeric,
  add column if not exists note text;

alter table public.monthly_pact_checkins
  drop constraint if exists monthly_pact_checkins_entry_kind_check,
  add constraint monthly_pact_checkins_entry_kind_check
    check (entry_kind in ('checkin', 'progress')),
  drop constraint if exists monthly_pact_checkins_progress_entry_check,
  add constraint monthly_pact_checkins_progress_entry_check
    check (
      (entry_kind = 'checkin' and reported_progress is null)
      or
      (entry_kind = 'progress' and reported_progress is not null and reported_progress >= 0)
    ),
  drop constraint if exists monthly_pact_checkins_note_check,
  add constraint monthly_pact_checkins_note_check
    check (note is null or char_length(note) <= 1000);

-- Keep the commitment total and its corresponding Journey event together.
create or replace function public.record_monthly_numeric_progress(
  p_monthly_pact_id uuid,
  p_user_id uuid,
  p_checkin_date date,
  p_reported_progress numeric,
  p_body text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.monthly_pact_commitments
  set reported_progress = p_reported_progress
  where monthly_pact_id = p_monthly_pact_id
    and user_id = p_user_id
    and tracking_mode = 'track';

  if not found then
    raise exception 'Numeric tracking is not available for this goal.';
  end if;

  insert into public.monthly_pact_checkins (
    monthly_pact_id, user_id, checkin_date, body, note, entry_kind, reported_progress
  ) values (
    p_monthly_pact_id, p_user_id, p_checkin_date, p_body, nullif(p_note, ''), 'progress', p_reported_progress
  );
end;
$$;

revoke all on function public.record_monthly_numeric_progress(uuid, uuid, date, numeric, text, text) from public;
grant execute on function public.record_monthly_numeric_progress(uuid, uuid, date, numeric, text, text) to service_role;
