import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { getAdminClient, verifyGymPactSession } from "../_shared/gympact-session.ts";
import { getDataEnvironment } from "../_shared/data-environment.ts";
import { ensureStepTrackerForPact } from "../_shared/step-tracking.ts";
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

serve(async (request) => {
  const corsHeaders = getCorsHeaders(request);

  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  try {
    const { sessionToken, pactId, athleteId, dataEnvironment, initials } = await request.json();
    const environment = getDataEnvironment(dataEnvironment);
    const session = await verifyGymPactSession(sessionToken);

    if (!session || !environment) {
      return new Response(JSON.stringify({ error: "Invalid session." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (typeof pactId !== "string" || typeof athleteId !== "string") {
      return new Response(JSON.stringify({ error: "Invalid pact." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (session.athlete_id !== athleteId) {
      return new Response(JSON.stringify({ error: "You can only sign in as the selected athlete." }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const normalizedInitials = typeof initials === "string" ? initials.trim().toUpperCase() : "";
    if (!normalizedInitials || normalizedInitials.length > 6) {
      return new Response(JSON.stringify({ error: "Add valid initials to sign and accept this Pact." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = getAdminClient();
    const { data: pendingPact, error: pactError } = await admin
      .from("pacts")
      .select("id, created_by, start_date, end_date, pact_participants(user_id), pact_requirements!pact_requirements_pact_id_fkey(custom_tracking_method,target_amount)")
      .eq("id", pactId)
      .eq("data_environment", environment)
      .eq("status", "pending")
      .maybeSingle();

    if (pactError) {
      throw pactError;
    }

    const isParticipant = pendingPact?.pact_participants
      ?.some(participant => participant.user_id === athleteId);

    if (!pendingPact || !isParticipant) {
      return new Response(JSON.stringify({ error: "Pending pact not found." }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (pendingPact.created_by === athleteId) {
      return new Response(JSON.stringify({ error: "Pact creators cannot accept their own Pact." }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const acceptedAt = new Date().toISOString();
    const daily = pendingPact.pact_requirements?.filter(requirement => requirement.custom_tracking_method === "daily") ?? [];
    if (daily.length) {
      const { eligible } = getPactStepDates({ ...pendingPact, active_at: acceptedAt });
      if (daily.some(requirement => Number(requirement.target_amount) > eligible.length)) {
        return Response.json({ error: "There aren’t enough pact days left to meet a daily goal. Ask your partner to send a new pact with updated dates." }, { status: 409, headers: corsHeaders });
      }
    }
    const { data: pact, error: updateError } = await admin
      .from("pacts")
      .update({
        status: "active",
        active_at: acceptedAt,
        accepted_initials: normalizedInitials,
        accepted_by: athleteId,
        accepted_at: acceptedAt,
      })
      .eq("id", pactId)
      .eq("data_environment", environment)
      .eq("status", "pending")
      .select("id, status, active_at")
      .maybeSingle();

    if (updateError) {
      throw updateError;
    }

    if (!pact) {
      return new Response(JSON.stringify({ error: "Pact is no longer pending." }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // A Pact-level Steps target automatically supplies each participant with
    // its matching individual Steps tracker. Existing goals are never
    // overwritten, which keeps this idempotent if the request is retried.
    await Promise.all((pendingPact.pact_participants ?? []).map(({ user_id }) =>
      ensureStepTrackerForPact(admin, pact.id, user_id),
    ));

    return new Response(JSON.stringify({ pact }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Unable to accept pact." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
