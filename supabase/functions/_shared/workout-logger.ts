const builtins: Record<string, [string, string]> = {
  boxing: ["Boxing", "time"], cardio: ["Cardio", "cardio"], hiit: ["HIIT", "time"],
  pullups: ["Pullups", "repetitions"], pushups: ["Pushups", "repetitions"],
};
const units: Record<string, string[]> = {
  time: ["minutes"], distance: ["miles", "kilometers"],
  cardio: ["minutes", "miles", "kilometers"], repetitions: ["reps", "sets", "sets_reps"],
};
const muscleNames = new Set(["Abs", "Back", "Biceps", "Chest", "Legs", "Shoulders", "Triceps"]);
export const workoutIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export type WorkoutActivity = { id: string; name: string; family: string; iconMuscle?: string };
export type WorkoutMeasurement = { activityId: string; unit: string; amount: number; repsPerSet?: number };
const normalize = (value: string) => value.trim().replace(/\s+/g, " ");

export function validateWorkoutDraft(rawMuscles: unknown, rawActivities: unknown, rawMeasurements: unknown) {
  if (!Array.isArray(rawMuscles) || !Array.isArray(rawActivities) || !Array.isArray(rawMeasurements) ||
    rawMuscles.length > 7 || rawActivities.length > 50 || rawMeasurements.length > 51) return null;
  const muscles = [...new Set(rawMuscles)];
  if (muscles.length !== rawMuscles.length || muscles.some(m => !muscleNames.has(m))) return null;
  const activities: WorkoutActivity[] = [];
  const names = new Set([...muscleNames, "Workout duration", ...Object.values(builtins).map(([name]) => name)].map(name => name.toLowerCase()));
  const ids = new Set<string>();
  for (const entry of rawActivities) {
    if (!entry || typeof entry.id !== "string" || ids.has(entry.id)) return null;
    if (Object.hasOwn(builtins, entry.id)) {
      const [name, family] = builtins[entry.id];
      activities.push({ id: entry.id, name, family });
    } else {
      const name = typeof entry.name === "string" ? normalize(entry.name) : "";
      if (!workoutIdPattern.test(entry.id) || !name || name.length > 40 || names.has(name.toLowerCase()) ||
        !["time", "distance", "repetitions"].includes(entry.family)) return null;
      names.add(name.toLowerCase());
      activities.push({ id: entry.id, name, family: entry.family,
        ...(muscleNames.has(entry.iconMuscle) ? { iconMuscle: entry.iconMuscle } : {}) });
    }
    ids.add(entry.id);
  }
  if (!muscles.length && !activities.length) return null;
  const allowed = new Map([["duration", units.time], ...activities.map(a => [a.id, units[a.family]] as const)]);
  const seen = new Set<string>();
  const measurements: WorkoutMeasurement[] = [];
  for (const row of rawMeasurements) {
    if (!row || !allowed.get(row.activityId)?.includes(row.unit) || seen.has(row.activityId) ||
      !Number.isFinite(row.amount) || row.amount <= 0 ||
      (!["miles", "kilometers"].includes(row.unit) && !Number.isSafeInteger(row.amount))) return null;
    if (row.unit === "sets_reps" && (!Number.isSafeInteger(row.repsPerSet) || row.repsPerSet <= 0 ||
      !Number.isSafeInteger(row.amount * row.repsPerSet))) return null;
    seen.add(row.activityId);
    measurements.push({ activityId: row.activityId, amount: row.amount, unit: row.unit,
      ...(row.unit === "sets_reps" ? { repsPerSet: row.repsPerSet } : {}) });
  }
  return {
    muscles: JSON.stringify(muscles),
    workout_activities: activities,
    activity_name: [...muscles, ...activities.map(a => a.name)].join(" · "),
    measurements,
    duration_minutes: null,
  };
}

export function workoutRepetitions(
  workout: { workout_activities?: unknown; measurements: unknown },
  activityId: "pushups" | "pullups",
) {
  if (!Array.isArray(workout.workout_activities) ||
    !workout.workout_activities.some(a => a?.id === activityId) || !Array.isArray(workout.measurements)) return 0;
  const row = workout.measurements.find(m => m?.activityId === activityId);
  if (!Number.isSafeInteger(row?.amount) || row.amount <= 0) return 0;
  if (row.unit === "reps") return row.amount;
  return row.unit === "sets_reps" && Number.isSafeInteger(row.repsPerSet) && row.repsPerSet > 0 &&
    Number.isSafeInteger(row.amount * row.repsPerSet) ? row.amount * row.repsPerSet : 0;
}
