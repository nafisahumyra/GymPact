import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { getAdminClient, verifyGymPactSession } from "../_shared/gympact-session.ts";
import { getDataEnvironment } from "../_shared/data-environment.ts";
import { getPactStepDates } from "../_shared/pact-requirements.ts";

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

function jsonResponse(body: unknown, status: number, corsHeaders: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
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
    const body = await request.json();
    const session = await verifyGymPactSession(body.sessionToken);
    const environment = getDataEnvironment(body.dataEnvironment);

    if (!session || !environment) {
      return jsonResponse({ error: "Invalid session." }, 401, corsHeaders);
    }

    const {
      createdBy,
      requirements,
      timeframe,
      wagerType,
      wagerDescription,
      startDate,
      endDate,
      initials,
    } = body;

    if (
      typeof createdBy !== "string" ||
      !Array.isArray(requirements) ||
      requirements.length === 0 ||
      requirements.some(requirement => (
        !requirement ||
        !["workouts", "hiit", "steps", "pushups", "pullups", "custom"].includes(requirement.type) ||
        !Number.isFinite(Number(requirement.targetAmount)) ||
        Number(requirement.targetAmount) <= 0 ||
        (requirement.type !== "custom" && !Number.isInteger(Number(requirement.targetAmount))) ||
        (requirement.type === "custom" && (typeof requirement.customName !== "string" || !requirement.customName.trim() || typeof requirement.unit !== "string" || !requirement.unit.trim()))
      )) ||
      new Set(requirements.filter(requirement => requirement.type !== "custom").map(requirement => requirement.type)).size !== requirements.filter(requirement => requirement.type !== "custom").length ||
      !requirements.some(requirement => requirement.type === "workouts") ||
      !["day", "week", "month"].includes(timeframe) ||
      !["reward", "punishment"].includes(wagerType) ||
      typeof wagerDescription !== "string" ||
      wagerDescription.trim().length === 0 ||
      typeof startDate !== "string" ||
      typeof endDate !== "string"
    ) {
      return jsonResponse({ error: "Invalid pact." }, 400, corsHeaders);
    }

    if (session.athlete_id !== createdBy) {
      return jsonResponse({ error: "You can only sign a Pact as the selected athlete." }, 403, corsHeaders);
    }

    const normalizedInitials = typeof initials === "string" ? initials.trim().toUpperCase() : "";
    if (timeframe === "week" && (!normalizedInitials || normalizedInitials.length > 6)) {
      return jsonResponse({ error: "Add valid initials to sign this weekly Pact." }, 400, corsHeaders);
    }

    if (timeframe === "week") {
      const start = new Date(`${startDate}T12:00:00Z`);
      const end = new Date(`${endDate}T12:00:00Z`);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) ||
        start.toISOString().slice(0, 10) !== startDate ||
        end.toISOString().slice(0, 10) !== endDate ||
        Math.round((end.getTime() - start.getTime()) / 86_400_000) !== 7) {
        return jsonResponse({ error: "Weekly Pacts must start on a valid day and run for exactly seven days." }, 400, corsHeaders);
      }
    }
    const invalidPace = requirements.some(requirement => requirement.showDailyPace != null &&
      (typeof requirement.showDailyPace !== "boolean" ||
        requirement.showDailyPace && (requirement.type !== "custom" || requirement.trackingMethod !== "weekly" || timeframe !== "week")));
    if (invalidPace) return jsonResponse({ error: "Daily pace is available for throughout-the-week goals only." }, 400, corsHeaders);
    const explicitCustom = requirements.filter(requirement => requirement.type === "custom" &&
      (requirement.trackingMethod != null || requirement.dailyAmount != null || requirement.dailyUnit != null));
    if (explicitCustom.length) {
      if (timeframe !== "week") return jsonResponse({ error: "Custom tracking methods are available for weekly Pacts." }, 400, corsHeaders);
      const { eligible } = getPactStepDates({ start_date: startDate, end_date: endDate, active_at: new Date().toISOString() });
      for (const requirement of explicitCustom) {
        const hasDailyDefinition = requirement.dailyAmount != null || requirement.dailyUnit != null;
        const validDailyDefinition = !hasDailyDefinition ||
          (typeof requirement.dailyAmount === "number" && Number.isFinite(requirement.dailyAmount) && requirement.dailyAmount > 0 &&
            typeof requirement.dailyUnit === "string" && requirement.dailyUnit.trim().length > 0 && requirement.dailyUnit.trim().length <= 24);
        if (!["daily", "weekly"].includes(requirement.trackingMethod) ||
          (requirement.trackingMethod === "weekly" && hasDailyDefinition) ||
          (requirement.trackingMethod === "daily" && (requirement.unit !== "days" || !validDailyDefinition))) {
          return jsonResponse({ error: "Enter a valid custom tracking definition." }, 400, corsHeaders);
        }
        if (requirement.trackingMethod === "daily" && (!Number.isInteger(Number(requirement.targetAmount)) || Number(requirement.targetAmount) > eligible.length)) {
          return jsonResponse({ error: `Daily goals must use a whole number of days, up to ${eligible.length} for this pact.` }, 400, corsHeaders);
        }
      }
    }

    const admin = getAdminClient();
    const { data: athletes, error: athletesError } = await admin
      .from("users")
      .select("id")
      .order("id");

    if (athletesError || athletes?.length !== 2 || !athletes.some(athlete => athlete.id === createdBy)) {
      return jsonResponse({ error: "Unknown athlete." }, 400, corsHeaders);
    }

    const participantIds = athletes.map(athlete => athlete.id);
    const { data: pact, error: pactError } = await admin.rpc("create_gympact_pact_with_custom_methods", {
      p_created_by: createdBy,
      p_timeframe: timeframe,
      p_wager_type: wagerType,
      p_wager_description: wagerDescription.trim(),
      p_start_date: startDate,
      p_end_date: endDate,
      p_participant_ids: participantIds,
      p_requirements: requirements,
      p_data_environment: environment,
      p_creator_initials: timeframe === "week" ? normalizedInitials : null,
    });

    if (pactError) {
      if (pactError.code === "23505") {
        return jsonResponse({ error: "An open Pact already exists.", code: "open-pact" }, 409, corsHeaders);
      }

      throw pactError;
    }

    return jsonResponse({
      pact: {
        id: pact.id,
        participants: participantIds,
        requirements,
        timeframe: pact.timeframe,
        wagerType: pact.wager_type,
        wagerDescription: pact.wager_description,
        status: pact.status,
        createdAt: pact.created_at,
        startDate: pact.start_date,
        endDate: pact.end_date,
        cancelledAt: pact.cancelled_at,
      },
    }, 201, corsHeaders);
  } catch {
    return jsonResponse({ error: "Unable to create pact." }, 500, corsHeaders);
  }
});
