-- Execute after the migration, inside one transaction which is always rolled
-- back. All newly inserted records are Dev fixtures, using an isolated week.
do $test$
declare
  a uuid; b uuid; fixture_pact uuid := gen_random_uuid(); tracker uuid;
  workout_a uuid := gen_random_uuid(); workout_b uuid := gen_random_uuid();
  snapshot jsonb;
  period_start constant date := date '2001-02-01';
  period_end constant date := date '2001-02-07';
begin
  -- Don't run the global deadline job on unrelated records during this test.
  if exists (select 1 from public.pacts where status='active' and active_at is not null
    and now() >= (end_date+1)::timestamp at time zone 'America/New_York') then
    raise exception 'Wait for the normal scheduler to finalize existing expired pacts before running this test.';
  end if;
  select id into strict a from public.users where display_name='Nafisa';
  select id into strict b from public.users where display_name='Mahfuzur';
  insert into public.pacts(id,created_by,timeframe,target_amount,wager_type,wager_description,status,start_date,end_date,
    participant_pair_key,active_at,data_environment)
  values(fixture_pact,a,'week',1,'reward','Rollback-only workout fixture','active',period_start,period_end,
    fixture_pact::text,'2001-02-01 05:00:00+00','dev');
  insert into public.pact_participants(pact_id,user_id) values(fixture_pact,a),(fixture_pact,b);
  insert into public.pact_requirements(pact_id,requirement_type,progress_key,target_amount)
    values(fixture_pact,'workouts','workouts',1),(fixture_pact,'pushups','pushups',100),(fixture_pact,'steps','steps',100);
  insert into public.exercise_goals(user_id,exercise_name,target_reps,data_environment)
    values(a,'Pushups',100,'dev') on conflict do nothing returning id into tracker;
  if tracker is null then
    select id into strict tracker from public.exercise_goals where user_id=a and exercise_name='Pushups' and data_environment='dev';
  end if;
  insert into public.exercise_set_logs(goal_id,user_id,exercise_name,reps,logged_at,data_environment)
    values(tracker,a,'Pushups',7,'2001-02-02 15:00:00+00','dev');
  insert into public.daily_step_totals(pact_id,user_id,local_date,steps,data_environment)
    values(fixture_pact,a,'2001-02-03',60,'dev');
  insert into public.workouts(id,user_id,muscles,activity_name,measurements,logged_at,data_environment,workout_activities)
  values(workout_a,a,'[]','Pushups','[{"activityId":"pushups","unit":"reps","amount":30}]','2001-02-01 05:00:00+00','dev','[{"id":"pushups"}]'),
    (workout_b,a,'[]','Pushups','[{"activityId":"pushups","unit":"sets_reps","amount":3,"repsPerSet":10}]','2001-02-08 04:59:59+00','dev','[{"id":"pushups"}]');
  -- Same primary key used by a retry: never adds a second workout/credit.
  insert into public.workouts(id,user_id,muscles,activity_name,measurements,logged_at,data_environment,workout_activities)
  values(workout_a,a,'[]','Pushups','[{"activityId":"pushups","unit":"reps","amount":30}]','2001-02-01 05:00:00+00','dev','[{"id":"pushups"}]')
  on conflict(id) do nothing;
  update public.workouts set measurements='[{"activityId":"pushups","unit":"reps","amount":20}]' where id=workout_a;
  insert into public.workouts(user_id,muscles,activity_name,measurements,logged_at,data_environment,workout_activities) values
    (a,'[]','Pushups','[{"activityId":"pushups","unit":"sets","amount":3}]','2001-02-02 15:00:00+00','dev','[{"id":"pushups"}]'),
    (a,'[]','Pushups','[{"activityId":"pushups","unit":"reps","amount":50}]','2001-02-08 05:00:00+00','dev','[{"id":"pushups"}]'),
    (a,'[]','Pushups','[{"activityId":"pushups","unit":"reps","amount":50}]','2001-02-01 04:59:59+00','dev','[{"id":"pushups"}]'),
    (b,'[]','Pushups','[{"activityId":"pushups","unit":"reps","amount":10}]','2001-02-03 16:00:00+00','dev','[{"id":"pushups"}]'),
    (a,'["Back"]','Back','[{"unit":"steps","amount":100}]','2001-02-03 15:00:00+00','dev',null);
  perform public.finalize_expired_gympact_pacts();
  select final_requirement_progress into strict snapshot from public.pacts where id=fixture_pact and status='completed';
  if (snapshot#>>array[a::text,'pushups','completed'])::numeric is distinct from 57::numeric
    or (snapshot#>>array[b::text,'pushups','completed'])::numeric is distinct from 10::numeric
    or (snapshot#>>array[a::text,'steps','completed'])::numeric is distinct from 60::numeric
    or (snapshot#>>array[a::text,'workouts','completed'])::numeric is distinct from 1::numeric then
    raise exception 'Unexpected deadline totals for fixture';
  end if;
  delete from public.workouts where id=workout_b;
  perform public.finalize_expired_gympact_pacts();
  if (select final_requirement_progress from public.pacts where id=fixture_pact) is distinct from snapshot then
    raise exception 'Completed pact was rewritten';
  end if;
end $test$;
