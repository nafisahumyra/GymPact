import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { getAdminClient, verifyGymPactSession } from "../_shared/gympact-session.ts";
import { getDataEnvironment } from "../_shared/data-environment.ts";
import { addUtcDays, getLocalMidnightUtc, getPactLocalDate, getPactWindow } from "../_shared/pact-requirements.ts";
import { getCorsHeaders } from "../_shared/exercise-tracking.ts";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function dateIsEligible(pact: { start_date: string; end_date: string; active_at: string | null }, localDate: string) {
  if (!DATE.test(localDate) || localDate < pact.start_date || localDate > pact.end_date) return false;
  const { start, endExclusive } = getPactWindow(pact);
  return getLocalMidnightUtc(localDate) >= new Date(start) && getLocalMidnightUtc(addUtcDays(localDate, 1)) <= endExclusive;
}

serve(async request => {
  const corsHeaders = getCorsHeaders(request);
  if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  try {
    const body = await request.json();
    const environment = getDataEnvironment(body.dataEnvironment);
    const session = await verifyGymPactSession(body.sessionToken);
    const userId = body.userId;
    if (!environment || !session?.athlete_id || session.athlete_id !== userId) return Response.json({ error: "You can only manage your own entries." }, { status: 401, headers: corsHeaders });
    if (typeof body.pactId !== "string" || typeof body.requirementId !== "string") return Response.json({ error: "Invalid custom requirement." }, { status: 400, headers: corsHeaders });
    const admin = getAdminClient();
    const { data: pact, error: pactError } = await admin.from("pacts")
      .select("id, status, start_date, end_date, active_at, data_environment, pact_participants(user_id)")
      .eq("id", body.pactId).eq("data_environment", environment).maybeSingle();
    if (pactError) throw pactError;
    if (!pact || pact.status !== "active" || !pact.pact_participants?.some(participant => participant.user_id === userId)) return Response.json({ error: "This custom requirement is not available." }, { status: 409, headers: corsHeaders });
    const { data: requirement, error: requirementError } = await admin.from("pact_requirements")
      .select("id, requirement_type, custom_name, unit").eq("id", body.requirementId).eq("pact_id", pact.id).maybeSingle();
    if (requirementError) throw requirementError;
    if (!requirement || requirement.requirement_type !== "custom") return Response.json({ error: "Custom requirement not found." }, { status: 404, headers: corsHeaders });

    const list = async () => {
      const { data, error } = await admin.from("weekly_requirement_entries")
        .select("id, local_date, amount, note, created_at, updated_at")
        .eq("pact_id", pact.id).eq("requirement_id", requirement.id).eq("user_id", userId).eq("data_environment", environment)
        .order("local_date", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    };
    if (body.action === "list") return Response.json({ requirement: { id: requirement.id, name: requirement.custom_name, unit: requirement.unit }, entries: await list() }, { headers: corsHeaders });

    if (body.action === "delete" && typeof body.entryId === "string") {
      const { error } = await admin.from("weekly_requirement_entries").delete()
        .eq("id", body.entryId).eq("pact_id", pact.id).eq("requirement_id", requirement.id).eq("user_id", userId).eq("data_environment", environment);
      if (error) throw error;
      return Response.json({ entries: await list() }, { headers: corsHeaders });
    }
    const localDate = typeof body.localDate === "string" ? body.localDate : "";
    if (!dateIsEligible(pact, localDate) || localDate > getPactLocalDate(new Date())) return Response.json({ error: "Choose a completed local day within this pact." }, { status: 400, headers: corsHeaders });
    const amount = Number(body.amount);
    const note = typeof body.note === "string" ? body.note.trim().slice(0, 1000) || null : null;
    if (!Number.isFinite(amount) || amount <= 0) return Response.json({ error: "Enter an amount greater than zero." }, { status: 400, headers: corsHeaders });

    if (body.action === "add") {
      const { error } = await admin.from("weekly_requirement_entries").insert({ pact_id: pact.id, requirement_id: requirement.id, user_id: userId, local_date: localDate, amount, note, data_environment: environment });
      if (error) throw error;
    } else if (body.action === "replace-day") {
      const { error: deleteError } = await admin.from("weekly_requirement_entries").delete()
        .eq("pact_id", pact.id).eq("requirement_id", requirement.id).eq("user_id", userId).eq("local_date", localDate).eq("data_environment", environment);
      if (deleteError) throw deleteError;
      const { error } = await admin.from("weekly_requirement_entries").insert({ pact_id: pact.id, requirement_id: requirement.id, user_id: userId, local_date: localDate, amount, note, data_environment: environment });
      if (error) throw error;
    } else if (body.action === "update" && typeof body.entryId === "string") {
      const { error } = await admin.from("weekly_requirement_entries").update({ local_date: localDate, amount, note, updated_at: new Date().toISOString() })
        .eq("id", body.entryId).eq("pact_id", pact.id).eq("requirement_id", requirement.id).eq("user_id", userId).eq("data_environment", environment);
      if (error) throw error;
    } else return Response.json({ error: "Invalid entry action." }, { status: 400, headers: corsHeaders });
    return Response.json({ entries: await list() }, { headers: corsHeaders });
  } catch (error) {
    console.error("weekly-custom-entries", error);
    return Response.json({ error: "Unable to save this custom entry." }, { status: 500, headers: corsHeaders });
  }
});
