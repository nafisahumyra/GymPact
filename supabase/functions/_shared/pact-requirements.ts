import type { getAdminClient } from "./gympact-session.ts";
import { classifyWorkoutForPact } from "./pact-workout-classification.ts";
import { workoutRepetitions } from "./workout-logger.ts";

type AdminClient = ReturnType<typeof getAdminClient>;

export type PactRequirement = {
  id: string;
  type: string;
  targetAmount: number;
  position: number;
  progressKey: string;
  customName: string | null;
  unit: string | null;
  trackingMethod: "daily" | "weekly" | null;
  dailyAmount: number | null;
  dailyUnit: string | null;
  showDailyPace: boolean;
};

type Participant = { userId: string; displayName: string };
type PactWindow = { start_date: string; end_date: string; active_at: string | null; data_environment?: string };

const PACT_TIME_ZONE = "America/New_York";

export function getPactLocalDate(instant: string | Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: PACT_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date(instant));
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function addUtcDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function getTimeZoneOffsetMs(instant: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: PACT_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(instant);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day),
    Number(values.hour), Number(values.minute), Number(values.second)) - instant.getTime();
}

export function getLocalMidnightUtc(date: string) {
  const utcMidnight = new Date(`${date}T00:00:00.000Z`);
  let result = new Date(utcMidnight.getTime() - getTimeZoneOffsetMs(utcMidnight));
  result = new Date(utcMidnight.getTime() - getTimeZoneOffsetMs(result));
  return result;
}

export function getPactWindow(pact: PactWindow) {
  const start = getLocalMidnightUtc(pact.start_date);
  const endExclusive = getLocalMidnightUtc(addUtcDays(pact.end_date, 1));
  const activeAt = pact.active_at ? new Date(pact.active_at) : null;
  return {
    start: activeAt && activeAt > start ? activeAt.toISOString() : start.toISOString(),
    endExclusive,
  };
}

// Match the Workouts strip: seven calendar dates ending on the inclusive
// deadline, or fewer for a shorter pact. Pre-activation dates are display-only.
export function getPactStepDates(pact: PactWindow) {
  const sevenDayStart = addUtcDays(pact.end_date, -6);
  const first = pact.start_date > sevenDayStart ? pact.start_date : sevenDayStart;
  const days: string[] = [];
  for (let date = first; date <= pact.end_date; date = addUtcDays(date, 1)) days.push(date);
  const activeDay = pact.active_at ? getPactLocalDate(pact.active_at) : pact.start_date;
  return { days, eligible: days.filter(date => date >= activeDay) };
}

function stepTotal(measurements: unknown) {
  if (!Array.isArray(measurements)) return 0;
  return measurements.reduce((total, measurement) => {
    if (!measurement || typeof measurement !== "object") return total;
    const item = measurement as { unit?: unknown; amount?: unknown };
    return item.unit === "steps" && typeof item.amount === "number" && item.amount > 0
      ? total + item.amount : total;
  }, 0);
}

export async function getStepTotalSummary(
  admin: AdminClient,
  pact: PactWindow & { id: string; active_at: string | null },
  userId: string,
) {
  const { start, endExclusive } = getPactWindow(pact);
  const environment = pact.data_environment ?? "production";
  const legacyByDate = new Map<string, number>();
  const addLegacy = (date: string, steps: number) => {
    legacyByDate.set(date, (legacyByDate.get(date) ?? 0) + steps);
  };
  const [{ data: workouts, error: workoutsError }, { data: logs, error: logsError }, { data: daily, error: dailyError }] = await Promise.all([
    admin.from("workouts").select("logged_at, measurements").eq("user_id", userId).eq("data_environment", environment).gte("logged_at", start).lt("logged_at", endExclusive.toISOString()),
    admin.from("weekly_step_logs").select("logged_at, steps").eq("pact_id", pact.id).eq("user_id", userId).gte("logged_at", start).lt("logged_at", endExclusive.toISOString()),
    admin.from("daily_step_totals").select("local_date, steps").eq("pact_id", pact.id).eq("user_id", userId).eq("data_environment", environment).gte("local_date", pact.start_date).lte("local_date", pact.end_date),
  ]);
  if (workoutsError) throw workoutsError;
  if (logsError) throw logsError;
  if (dailyError) throw dailyError;
  (workouts ?? []).forEach(workout => {
    const steps = stepTotal(workout.measurements);
    if (steps) addLegacy(getPactLocalDate(workout.logged_at), steps);
  });
  (logs ?? []).forEach(log => addLegacy(getPactLocalDate(log.logged_at), Number(log.steps) || 0));

  // Preserve already-counted daily records and also count the submitted daily
  // total for a displayed activation day, even when activation was midday.
  const eligible = new Set(getPactStepDates(pact).eligible);
  const explicitByDate = new Map<string, number>();
  (daily ?? []).forEach(record => {
    if (eligible.has(record.local_date) || getLocalMidnightUtc(record.local_date) >= new Date(start)) {
      explicitByDate.set(record.local_date, Number(record.steps) || 0);
    }
  });
  const dates = new Set([...legacyByDate.keys(), ...explicitByDate.keys()]);
  let total = 0;
  let legacyTotal = 0;
  explicitByDate.forEach(value => { total += value; });
  legacyByDate.forEach((value, date) => {
    if (!explicitByDate.has(date)) { total += value; legacyTotal += value; }
  });
  return { total, legacyTotal, explicitByDate, legacyByDate, dates };
}

function repetitionTotal(measurements: unknown) {
  if (!Array.isArray(measurements)) return 0;
  return measurements.reduce((total, measurement) => {
    if (!measurement || typeof measurement !== "object") return total;
    const item = measurement as { unit?: unknown; amount?: unknown };
    return item.unit === "reps" && typeof item.amount === "number" && item.amount > 0
      ? total + item.amount : total;
  }, 0);
}

export async function getPactRequirements(admin: AdminClient, pactId: string): Promise<PactRequirement[]> {
  const { data, error } = await admin
    .from("pact_requirements")
    .select("id, requirement_type, target_amount, position, progress_key, custom_name, unit, custom_tracking_method, daily_amount, daily_unit, show_daily_pace")
    .eq("pact_id", pactId)
    .order("position");
  if (error) throw error;
  return (data ?? []).map(item => ({
    id: item.id,
    type: item.requirement_type,
    targetAmount: Number(item.target_amount),
    position: Number(item.position),
    progressKey: item.progress_key || item.requirement_type,
    customName: item.custom_name || null,
    unit: item.unit || null,
    trackingMethod: item.custom_tracking_method ?? null,
    dailyAmount: item.daily_amount == null ? null : Number(item.daily_amount),
    dailyUnit: item.daily_unit ?? null,
    showDailyPace: item.show_daily_pace === true,
  }));
}

export async function getPactRequirementProgress(
  admin: AdminClient,
  pact: PactWindow & { id: string; active_at: string | null },
  participants: Participant[],
  requirements: PactRequirement[],
) {
  const empty = participants.map(participant => ({
    ...participant,
    requirements: requirements.map(requirement => ({ ...requirement, completed: 0 })),
    isComplete: false,
  }));
  if (!pact.active_at || participants.length === 0) return empty;

  const { start, endExclusive } = getPactWindow(pact);
  const { data: workouts, error } = await admin
    .from("workouts")
    .select("user_id, muscles, measurements, workout_activities")
    .in("user_id", participants.map(participant => participant.userId))
    .eq("data_environment", pact.data_environment ?? "production")
    .gte("logged_at", start)
    .lt("logged_at", endExclusive.toISOString());
  if (error) throw error;

  const totals = new Map<string, { workouts: number; hiit: number; steps: number; pushups: number; pullups: number }>();
  participants.forEach(participant => totals.set(participant.userId, { workouts: 0, hiit: 0, steps: 0, pushups: 0, pullups: 0 }));
  (workouts ?? []).forEach(workout => {
    const total = totals.get(workout.user_id) ?? { workouts: 0, hiit: 0, steps: 0, pushups: 0, pullups: 0 };
    const structured = Array.isArray(workout.workout_activities);
    const classified = classifyWorkoutForPact(workout.muscles, requirements, workout.workout_activities);
    total.workouts += classified.workouts;
    total.hiit += classified.hiit;
    const legacyReps = structured ? 0 : repetitionTotal(workout.measurements);
    total.pushups += classified.pushups ? (structured ? workoutRepetitions(workout, "pushups") : legacyReps) : 0;
    total.pullups += classified.pullups ? (structured ? workoutRepetitions(workout, "pullups") : legacyReps) : 0;
    totals.set(workout.user_id, total);
  });

  const repTypes = requirements.filter(requirement => requirement.type === "pushups" || requirement.type === "pullups");
  if (repTypes.length) {
    const exerciseNames = repTypes.map(requirement => requirement.type === "pushups" ? "Pushups" : "Pullups");
    const { data: exerciseLogs, error: exerciseLogsError } = await admin
      .from("exercise_set_logs")
      .select("user_id, exercise_name, reps, logged_at")
      .in("user_id", participants.map(participant => participant.userId))
      .in("exercise_name", exerciseNames)
      .eq("data_environment", pact.data_environment ?? "production")
      .gte("logged_at", start)
      .lt("logged_at", endExclusive.toISOString());
    if (exerciseLogsError) throw exerciseLogsError;
    (exerciseLogs ?? []).forEach(log => {
      const total = totals.get(log.user_id) ?? { workouts: 0, hiit: 0, steps: 0, pushups: 0, pullups: 0 };
      if (log.exercise_name === "Pushups") total.pushups += Number(log.reps) || 0;
      if (log.exercise_name === "Pullups") total.pullups += Number(log.reps) || 0;
      totals.set(log.user_id, total);
    });
  }

  const stepSummaries = await Promise.all(participants.map(async participant => ({
    userId: participant.userId,
    summary: await getStepTotalSummary(admin, pact, participant.userId),
  })));
  stepSummaries.forEach(({ userId, summary }) => {
    const total = totals.get(userId) ?? { workouts: 0, hiit: 0, steps: 0, pushups: 0, pullups: 0 };
    total.steps = summary.total;
    totals.set(userId, total);
  });

  const customRequirements = requirements.filter(requirement => requirement.type === "custom");
  const customTotals = new Map<string, number>();
  const completedDates = new Map<string, Set<string>>();
  if (customRequirements.length) {
    const { data: rows, error: customError } = await admin
      .from("weekly_custom_goal_progress")
      .select("requirement_id, user_id, amount")
      .eq("pact_id", pact.id)
      .eq("data_environment", pact.data_environment ?? "production")
      .in("requirement_id", customRequirements.map(requirement => requirement.id))
      .in("user_id", participants.map(participant => participant.userId));
    if (customError) throw customError;
    (rows ?? []).forEach(row => {
      customTotals.set(`${row.user_id}:${row.requirement_id}`, Number(row.amount) || 0);
    });
  }
  const dailyRequirements = customRequirements.filter(requirement => requirement.trackingMethod === "daily");
  const customWeek = dailyRequirements.length ? getPactStepDates(pact) : null;
  if (customWeek) {
    const { data: rows, error: daysError } = await admin.from("weekly_custom_goal_days")
      .select("requirement_id, user_id, local_date")
      .eq("pact_id", pact.id).eq("data_environment", pact.data_environment ?? "production")
      .in("requirement_id", dailyRequirements.map(requirement => requirement.id))
      .in("user_id", participants.map(participant => participant.userId));
    if (daysError) throw daysError;
    (rows ?? []).forEach(row => {
      const key = `${row.user_id}:${row.requirement_id}`;
      if (!completedDates.has(key)) completedDates.set(key, new Set());
      completedDates.get(key)!.add(row.local_date);
    });
  }
  const customEligibleDays = new Set(customWeek?.eligible);

  return participants.map(participant => {
    const totalsForAthlete = totals.get(participant.userId) ?? { workouts: 0, hiit: 0, steps: 0, pushups: 0, pullups: 0 };
    const progress = requirements.map(requirement => {
      const raw = requirement.type === "custom"
        ? (customTotals.get(`${participant.userId}:${requirement.id}`) ?? 0)
        : (totalsForAthlete[requirement.type as "workouts" | "hiit" | "steps" | "pushups" | "pullups"] ?? 0);
      return {
        ...requirement,
        completed: Math.min(raw, requirement.targetAmount),
        rawCompleted: raw,
        ...(requirement.trackingMethod === "daily" && customWeek ? {
          customDays: customWeek.days.map(date => ({
            date, eligible: customEligibleDays.has(date),
            completed: completedDates.get(`${participant.userId}:${requirement.id}`)?.has(date) ?? false,
          })),
        } : {}),
      };
    });
    // Internal composition data: get-current-pact can derive today's pace
    // without a second pass through the same three step-total queries.
    const stepSummary = stepSummaries.find(item => item.userId === participant.userId)?.summary ?? null;
    return { ...participant, requirements: progress, isComplete: progress.every(item => item.completed >= item.targetAmount), stepSummary };
  });
}

export async function getAthletePactCompletion(
  admin: AdminClient,
  pact: PactWindow & { id: string; active_at: string | null },
  userId: string,
) {
  const requirements = await getPactRequirements(admin, pact.id);
  if (requirements.length === 0) return false;
  const [progress] = await getPactRequirementProgress(
    admin,
    pact,
    [{ userId, displayName: "GymPact athlete" }],
    requirements,
  );
  return progress?.isComplete === true;
}
