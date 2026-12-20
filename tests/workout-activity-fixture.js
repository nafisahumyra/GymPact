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
window.GymPactSupabase = {getClient:() => ({functions:{invoke:async (name,{body} = {}) => {
    if (name === "list-workouts") return {data:{workouts:[activityFixtureWorkout]}};
    if (name === "edit-workout") {
        workoutEditRequests.push(body);
        activityFixtureWorkout.logged_at = body.loggedAt;
        return {data:{workout:{...activityFixtureWorkout, id:activityFixtureWorkout.id.split(":")[1]}}};
    }
    if (name === "get-dashboard-summary") return {data:{totalWorkouts:1,pactStreak:0}};
    if (name === "get-current-pact") return {data:{pact:null}};
    return {data:{}};
}}})};
