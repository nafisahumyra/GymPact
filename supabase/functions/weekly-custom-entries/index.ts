import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { getAdminClient, verifyGymPactSession } from "../_shared/gympact-session.ts";
import { getDataEnvironment } from "../_shared/data-environment.ts";
import { getCorsHeaders } from "../_shared/exercise-tracking.ts";

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

serve(async request => {
  const headers = getCorsHeaders(request);
  if (request.method === "OPTIONS") return new Response(null, { headers });
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers });
  try {
    const { action, sessionToken, dataEnvironment, userId, pactId, requirementId, total } = await request.json();
    const environment = getDataEnvironment(dataEnvironment);
    const session = await verifyGymPactSession(sessionToken);
    if (!environment || !session?.athlete_id || session.athlete_id !== userId) {
      return Response.json({ error: "You can only update your own goal." }, { status: 401, headers });
    }
    if (action !== "set-total" || typeof pactId !== "string" || !UUID.test(pactId) || typeof requirementId !== "string" || !UUID.test(requirementId)) {
      return Response.json({ error: "This update is unavailable. Refresh GymPact and try again." }, { status: 400, headers });
    }
    if (typeof total !== "number" || !Number.isFinite(total) || total < 0) {
      return Response.json({ error: "Enter a total of zero or more." }, { status: 400, headers });
    }
    const admin = getAdminClient();
    const { data: saved, error } = await admin.rpc("set_weekly_custom_goal_total", {
      p_pact_id: pactId, p_requirement_id: requirementId, p_user_id: userId, p_environment: environment, p_amount: total,
    });
    if (error) throw error;
    if (!saved) return Response.json({ error: "This goal is not available for updates right now." }, { status: 409, headers });
    return Response.json({ total }, { headers });
  } catch (error) {
    console.error("weekly-custom-goal-total", error);
    return Response.json({ error: "Couldn’t save your goal progress. Please try again." }, { status: 500, headers });
  }
});
