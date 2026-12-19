import assert from "node:assert/strict";
import {test} from "node:test";
import {registerHooks} from "node:module";
// These functions are ES modules in Deno; the root package is CommonJS.
registerHooks({load(url,context,next) {
  return next(url,url.includes("/supabase/functions/") && url.endsWith(".ts") ? {...context,format:"module-typescript"} : context);
}});
const {validateWorkoutDraft,workoutRepetitions} = await import("../supabase/functions/_shared/workout-logger.ts");
const {getPactRequirementProgress,getPactWindow} = await import("../supabase/functions/_shared/pact-requirements.ts");

const draft = (activities,measurements,muscles = []) => validateWorkoutDraft(muscles,activities,measurements);
const pushups = {id:"pushups"};
const reps = amount => ({activityId:"pushups",unit:"reps",amount});
const combo = {activityId:"pushups",unit:"sets_reps",amount:3,repsPerSet:10};
const sets = {activityId:"pushups",unit:"sets",amount:3};
const custom = {id:"18ac7271-a76e-4131-9d04-7965043c6dcf",name:"Wall pushups",family:"repetitions"};

test("credit comes only from the canonical selected activity and its single measurement",() => {
  for (const [measurement,expected] of [[reps(30),30],[combo,30],[sets,0]]) {
    assert.equal(workoutRepetitions(draft([pushups],[measurement]),"pushups"),expected);
  }
  assert.equal(workoutRepetitions(draft([pushups],[]),"pushups"),0);
  assert.equal(workoutRepetitions(draft([custom],[{activityId:custom.id,unit:"reps",amount:40}]),"pushups"),0);
  assert.equal(draft([{...custom,name:"Pushups"}],[]),null);
  assert.equal(draft([pushups],[reps(30),combo]),null);
  assert.equal(draft([pushups],[{...combo,repsPerSet:0}]),null);
  assert.equal(draft([pushups],[reps(2.5)]),null);
  assert.equal(draft([pushups],[{...reps(25),unit:"minutes"}]),null);
  assert.equal(draft([],[],[]),null);
  assert.equal(draft([],[],["Back"]).activity_name,"Back");
  assert.equal(draft([{id:"cardio"}],[{activityId:"cardio",unit:"kilometers",amount:1.609344}]).measurements[0].amount,1.609344);
  assert.equal(draft([{id:"cardio"}],[{activityId:"cardio",unit:"steps",amount:7}]),null);
  assert.equal(draft([{...custom,iconMuscle:"Shoulders"}],[]).workout_activities[0].iconMuscle,"Shoulders");
  assert.equal(draft([{...custom,iconMuscle:"not a muscle"}],[]).workout_activities[0].iconMuscle,undefined);
  assert.equal(draft([{...pushups,iconMuscle:"Shoulders"}],[]).workout_activities[0].iconMuscle,undefined);
});

function fixture(tables) {
  return {from(table) {
    let rows = [...(tables[table] || [])];
    const builder = {
      select:() => builder,
      eq:(k,v) => { rows = rows.filter(r => r[k] === v); return builder; },
      in:(k,vs) => { rows = rows.filter(r => vs.includes(r[k])); return builder; },
      gte:(k,v) => { rows = rows.filter(r => r[k] >= v); return builder; },
      lt:(k,v) => { rows = rows.filter(r => r[k] < v); return builder; },
      lte:(k,v) => { rows = rows.filter(r => r[k] <= v); return builder; },
      then:resolve => resolve({data:rows,error:null})
    };
    return builder;
  }};
}

test("authoritative totals isolate athletes, environments and activity dates and reflect replace/remove",async () => {
  const pact = {id:"pact",start_date:"2026-10-30",end_date:"2026-11-05",active_at:"2026-10-30T15:00:00.000Z",data_environment:"dev"};
  assert.deepEqual(getPactWindow(pact), {start:pact.active_at,endExclusive:new Date("2026-11-06T05:00:00Z")});
  const participants = [{userId:"you",displayName:"You"},{userId:"partner",displayName:"Partner"}];
  const requirements = ["workouts","pushups","pullups"].map(type => ({id:type,type,progressKey:type,targetAmount:100}));
  const session = draft([pushups,{id:"pullups"},{id:"cardio"}],[combo,{activityId:"pullups",unit:"reps",amount:11},{activityId:"cardio",unit:"minutes",amount:16}],["Back"]);
  const workout = (id,user_id,logged_at,values=session,data_environment="dev") => ({id,user_id,data_environment,logged_at,...values});
  const rows = new Map([
    ["one",workout("one","you","2026-10-30T15:00:00.000Z")],
    ["two",workout("two","you","2026-11-06T04:59:59.000Z",draft([pushups],[reps(30)]))],
    ["sets",workout("sets","you","2026-11-04T18:00:00.000Z",draft([pushups],[sets]))],
    ["partner",workout("partner","partner","2026-11-04T18:00:00.000Z",draft([pushups],[reps(8)]))],
    ["late",workout("late","you","2026-11-06T05:00:00.000Z")],
    ["early",workout("early","you","2026-10-30T14:59:59.000Z")],
    ["main",workout("main","you","2026-11-04T18:00:00.000Z",session,"production")],
    ["custom",workout("custom","you","2026-11-04T18:00:00.000Z",draft([custom],[{activityId:custom.id,unit:"reps",amount:22}]))],
    ["legacy",workout("legacy","you","2026-11-04T18:00:00.000Z",{muscles:'["Pushups"]',measurements:[{unit:"reps",amount:4}]})]
  ]);
  const direct = [{user_id:"you",exercise_name:"Pushups",reps:7,data_environment:"dev",logged_at:"2026-11-03T18:00:00.000Z"}];
  const totals = async () => (await getPactRequirementProgress(fixture({workouts:[...rows.values()],exercise_set_logs:direct}),pact,participants,requirements))
    .map(a => a.requirements.map(r => r.rawCompleted));
  assert.deepEqual(await totals(),[[1,71,11],[0,8,0]]);
  rows.set("two",workout("two","you","2026-11-06T04:59:59.000Z",draft([pushups],[reps(20)])));
  assert.deepEqual(await totals(),[[1,61,11],[0,8,0]]);
  rows.set("two",workout("two","you","2026-11-06T04:59:59.000Z",draft([{id:"cardio"}],[])));
  assert.deepEqual(await totals(),[[2,41,11],[0,8,0]]);
  rows.delete("one");
  assert.deepEqual(await totals(),[[2,11,0],[0,8,0]]);
});
