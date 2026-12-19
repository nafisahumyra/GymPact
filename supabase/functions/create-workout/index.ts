import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { getAdminClient, verifyGymPactSession } from "../_shared/gympact-session.ts";
import { finalizeDueActivePacts } from "../_shared/pact-finalization.ts";
import { getAthletePactCompletion } from "../_shared/pact-requirements.ts";
import { getActivePactForAthlete } from "../_shared/step-tracking.ts";
import { getDataEnvironment } from "../_shared/data-environment.ts";
import { validateWorkoutDraft, workoutIdPattern } from "../_shared/workout-logger.ts";

const measurementUnits = new Set(["minutes", "reps", "sets", "miles", "steps"]);

type Measurement = {
  amount: number;
  unit: string;
};

const allowedOrigins = new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://nafisahumyra.github.io",
]);

function getCorsHeaders(request: Request) {
  const origin = request.headers.get("origin") ?? "";

  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };

  if (allowedOrigins.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
}

serve(async (request) => {
  const corsHeaders = getCorsHeaders(request);

  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  try {
    const loggedAt = new Date().toISOString();
    const formData = await request.formData();
    const session = await verifyGymPactSession(formData.get("sessionToken"));
    const environment = getDataEnvironment(formData.get("dataEnvironment"));

    if (!session || !environment) {
      return new Response(JSON.stringify({ error: "Invalid session." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = formData.get("userId");
    const activityName = String(formData.get("activityName") ?? "").trim();
    const notes = formData.get("notes");
    const photo = formData.get("photo");
    const requestId = formData.get("requestId");
    const structured = formData.has("activities");
    let muscles: unknown;
    let rawMeasurements: unknown;
    let activities: unknown;

    try {
      muscles = JSON.parse(String(formData.get("muscles") ?? ""));
    } catch {
      muscles = null;
    }

    try {
      rawMeasurements = JSON.parse(String(formData.get("measurements") ?? ""));
      if (structured) activities = JSON.parse(String(formData.get("activities")));
    } catch {
      rawMeasurements = null;
    }

    const measurements: Measurement[] = Array.isArray(rawMeasurements)
      ? rawMeasurements.filter((measurement): measurement is Measurement => (
        typeof measurement === "object" &&
        measurement !== null &&
        !Array.isArray(measurement) &&
        typeof (measurement as Measurement).amount === "number" &&
        Number.isFinite((measurement as Measurement).amount) &&
        (measurement as Measurement).amount > 0 &&
        typeof (measurement as Measurement).unit === "string" &&
        measurementUnits.has((measurement as Measurement).unit)
      ))
      : [];

    const selectedMuscles = Array.isArray(muscles)
      ? muscles.filter(muscle => typeof muscle === "string" && muscle.trim())
      : [];
    const draft = structured ? validateWorkoutDraft(muscles, activities, rawMeasurements) : null;

    if (
      typeof userId !== "string" ||
      session.athlete_id !== userId ||
      (structured
        ? !draft || typeof requestId !== "string" || !workoutIdPattern.test(requestId)
        : !activityName || !Array.isArray(rawMeasurements) || !rawMeasurements.length || measurements.length !== rawMeasurements.length) ||
      !(photo instanceof File) ||
      photo.size === 0 ||
      photo.size > 500 * 1024 ||
      (structured && (photo.type !== "image/jpeg" ||
        String(new Uint8Array(await photo.slice(0, 3).arrayBuffer())) !== "255,216,255"))
    ) {
      return new Response(JSON.stringify({ error: "Invalid workout." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = getAdminClient();
    const { data: athlete, error: athleteError } = await admin
      .from("users")
      .select("id")
      .eq("id", userId)
      .maybeSingle();

    if (athleteError || !athlete) {
      return new Response(JSON.stringify({ error: "Unknown athlete." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const workoutId = structured ? String(requestId) : crypto.randomUUID();
    const fields = "id, user_id, activity_name, muscles, measurements, duration_minutes, notes, photo_path, logged_at, workout_activities";
    const readSaved = () => admin.from("workouts").select(fields)
      .eq("id", workoutId).eq("user_id", userId).eq("data_environment", environment).maybeSingle();
    const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
      status, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
    if (structured) {
      const { data: saved, error } = await readSaved();
      if (error) throw error;
      if (saved) return response({ workout: saved });
    }

    // Each attempt owns its uploaded file. A losing concurrent retry can
    // delete its file without touching the proof on the winning workout.
    const photoPath = `${environment === "dev" ? "dev/" : ""}${userId}/${workoutId}${structured ? "-" + crypto.randomUUID() : ""}.jpg`;
    const { error: uploadError } = await admin.storage
      .from("workout-proofs")
      .upload(photoPath, photo, {
        contentType: "image/jpeg",
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data: workout, error: workoutError } = await admin
      .from("workouts")
      .insert({
        id: workoutId,
        user_id: userId,
        ...(draft ?? {
          muscles: JSON.stringify(selectedMuscles.length > 0 ? selectedMuscles : [activityName]),
          activity_name: activityName,
          measurements,
          duration_minutes: null,
        }),
        notes: typeof notes === "string" && notes ? notes : null,
        photo_path: photoPath,
        data_environment: environment,
        logged_at: loggedAt,
      })
      .select(fields)
      .single();

    if (workoutError) {
      if (structured) {
        const { data: saved } = await readSaved();
        if (saved?.photo_path === photoPath) return response({ workout: saved });
        if (saved || /^[0-9A-Z]{5}$/.test(workoutError.code ?? "")) {
          await admin.storage.from("workout-proofs").remove([photoPath]);
        }
        if (saved) return response({ workout: saved });
      } else await admin.storage.from("workout-proofs").remove([photoPath]);
      throw workoutError;
    }

    // A committed workout is a successful save even if a follow-up read fails.
    let pactId = null;
    let pactParticipantComplete = false;
    try {
      const activePact = await getActivePactForAthlete(admin, userId, environment);
      pactId = activePact?.id ?? null;
      if (activePact) pactParticipantComplete = await getAthletePactCompletion(admin, activePact, userId);
      await finalizeDueActivePacts(admin);
    } catch {
      console.warn("Workout saved; pact refresh deferred.");
    }
    return response({ workout, pactId, pactParticipantComplete }, 201);
  } catch {
    return new Response(JSON.stringify({ error: "Unable to log workout." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
