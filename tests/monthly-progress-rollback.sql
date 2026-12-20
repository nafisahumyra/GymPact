-- Run within a transaction that rolls back. Every inserted record is Dev-only.
do $test$
declare
  a uuid; b uuid; pact_id uuid := gen_random_uuid();
  first_id uuid := gen_random_uuid(); note_id uuid := gen_random_uuid(); zero_id uuid := gen_random_uuid();
  fixture_date constant date := date '2001-03-14';
  count_before integer;
begin
  select id into strict a from public.users where display_name='Nafisa';
  select id into strict b from public.users where display_name='Mahfuzur';
  insert into public.monthly_pacts(id,month_start,created_by,recipient_id,consequence,status,data_environment)
  values(pact_id,'2001-03-01',a,b,'Rollback-only progress fixture','active','dev');
  insert into public.monthly_pact_commitments(monthly_pact_id,user_id,goal,signature,goal_type,tracking_mode,target,unit,reported_progress)
  values(pact_id,a,'Run','AA','cumulative','track',20,'miles',7),(pact_id,b,'Stretch','BB','cumulative','track',60,'minutes',61.125);
  perform public.record_monthly_numeric_progress(pact_id,a,fixture_date,9,'Progress updated to 9 / 20 miles','Test note',first_id);
  perform public.record_monthly_numeric_progress(pact_id,a,fixture_date,9,'Progress updated to 9 / 20 miles','Test note',first_id);
  if (select reported_progress from public.monthly_pact_commitments where monthly_pact_id=pact_id and user_id=a) <> 9
    or (select count(*) from public.monthly_pact_checkins where monthly_pact_id=pact_id) <> 1
    or not exists(select 1 from public.monthly_pact_checkins where id=first_id and note='Test note' and reported_progress=9 and entry_kind='progress')
    then raise exception 'Expected one atomic replacement and one Journey entry'; end if;
  begin
    perform public.record_monthly_numeric_progress(pact_id,a,fixture_date,21,'Invalid',null,gen_random_uuid());
    raise exception 'Above-target save was accepted';
  exception when sqlstate '22023' then null; end;
  perform public.record_monthly_numeric_progress(pact_id,b,fixture_date,61.125,'Existing total above target','Note only',note_id);
  perform public.record_monthly_numeric_progress(pact_id,a,fixture_date,0,'Progress updated to 0 / 20 miles',null,zero_id);
  -- Delayed retries must not roll the latest total back to the first save.
  perform public.record_monthly_numeric_progress(pact_id,a,fixture_date,9,'Progress updated to 9 / 20 miles','Test note',first_id);
  if (select reported_progress from public.monthly_pact_commitments where monthly_pact_id=pact_id and user_id=a) <> 0
    or (select reported_progress from public.monthly_pact_commitments where monthly_pact_id=pact_id and user_id=b) <> 61.125
    or (select count(*) from public.monthly_pact_checkins where monthly_pact_id=pact_id) <> 3
    or exists(select 1 from public.monthly_pact_commitments where monthly_pact_id=pact_id and completed_at is not null)
    then raise exception 'Incorrect retained amount, ownership or outcome'; end if;
  select count(*) into count_before from public.monthly_pact_checkins where monthly_pact_id=pact_id;
  begin
    perform public.record_monthly_numeric_progress(pact_id,a,fixture_date,3,'Valid value',repeat('x',1001),gen_random_uuid());
    raise exception 'Expected the invalid note to fail';
  exception when check_violation then null; end;
  if (select reported_progress from public.monthly_pact_commitments where monthly_pact_id=pact_id and user_id=a) <> 0
    or (select count(*) from public.monthly_pact_checkins where monthly_pact_id=pact_id) <> count_before
    then raise exception 'Failed insert persisted a partial update'; end if;
end $test$;
