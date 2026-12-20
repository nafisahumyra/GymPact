// Testing-only fixture for the real dashboard Activity menu and edit form.
sessionStorage.setItem("gymPactSessionToken","fixture-only");
sessionStorage.setItem("gymPactSelectedAthleteId","workout-editor");
window.workoutEditRequests = [];
const activityFixtureWorkout = {
    id:"workout:3a072ab9-016c-4987-bd1a-34dbd9c62538", activity_type:"workout", user_id:"workout-editor",
    athlete_name:"Tester", logged_at:"2025-01-03T05:23:00.000Z", activity_name:"Cardio",
    muscles:"[]", workout_activities:[{id:"cardio",name:"Cardio",family:"cardio"}],
    measurements:[{activityId:"cardio",unit:"miles",amount:2.5}], notes:"Keep original notes"
};
const fixtureNow = new Date();
const fixtureMonthParts = new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",month:"numeric",year:"numeric"}).formatToParts(fixtureNow);
const fixtureYear = Number(fixtureMonthParts.find(part=>part.type==="year").value);
const fixtureMonth = Number(fixtureMonthParts.find(part=>part.type==="month").value);
const fixtureMonthStart = `${fixtureYear}-${String(fixtureMonth).padStart(2,"0")}-01`;
const fixtureMonthEnd = new Date(Date.UTC(fixtureYear,fixtureMonth,0)).toISOString().slice(0,10);
const activityFixtureMonth = {
    id:"monthly-fixture",status:"active",monthStart:fixtureMonthStart,monthEnd:fixtureMonthEnd,
    monthLabel:new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",month:"long",year:"numeric"}).format(fixtureNow),
    createdBy:"workout-editor",recipientId:"fixture-partner",consequence:"Fixture",
    participants:[{userId:"workout-editor",displayName:"Tester"},{userId:"fixture-partner",displayName:"Partner"}],
    commitments:[
        {userId:"workout-editor",displayName:"Tester",goal:"Run",goalType:"cumulative",trackingMode:"track",target:20,unit:"miles",reportedProgress:7},
        {userId:"fixture-partner",displayName:"Partner",goal:"Stretch",goalType:"cumulative",trackingMode:"track",target:30,unit:"minutes",reportedProgress:10}
    ],checkins:[]
};
window.fixtureMonthlyRequests = [];
window.GymPactSupabase = {getClient:() => ({functions:{invoke:async (name,{body} = {}) => {
    if (name === "list-workouts") return {data:{workouts:[activityFixtureWorkout]}};
    if (name === "edit-workout") {
        workoutEditRequests.push(body);
        activityFixtureWorkout.logged_at = body.loggedAt;
        return {data:{workout:{...activityFixtureWorkout, id:activityFixtureWorkout.id.split(":")[1]}}};
    }
    if (name === "get-dashboard-summary") return {data:{totalWorkouts:1,pactStreak:0}};
    if (name === "get-current-pact") return {data:{pact:null}};
    if (name === "monthly-pacts" && body?.action === "get") return {data:{pact:activityFixtureMonth}};
    if (name === "monthly-pacts" && body?.action === "progress") {
        fixtureMonthlyRequests.push(body);
        activityFixtureMonth.commitments[0].reportedProgress=body.reportedProgress;
        activityFixtureMonth.checkins.push({id:body.requestId,userId:body.userId,date:fixtureMonthStart,
            body:`Progress updated to ${body.reportedProgress} / 20 miles`,entryKind:"progress",note:body.note});
        return {data:{progressSaved:true}};
    }
    return {data:{}};
}}})};
