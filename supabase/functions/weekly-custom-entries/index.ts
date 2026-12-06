import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { getAdminClient, verifyGymPactSession } from "../_shared/gympact-session.ts";
import { getDataEnvironment } from "../_shared/data-environment.ts";
import { getCorsHeaders } from "../_shared/exercise-tracking.ts";
import { getPactLocalDate, getPactStepDates } from "../_shared/pact-requirements.ts";

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

serve(async request => {
  const headers = getCorsHeaders(request);
  if (request.method === "OPTIONS") return new Response(null, { headers });
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers });
  try {
    const { action, sessionToken, dataEnvironment, userId, pactId, requirementId, total, date, amount, entryId } = await request.json();
    const environment = getDataEnvironment(dataEnvironment);
    const session = await verifyGymPactSession(sessionToken);
    if (!environment || !session?.athlete_id || session.athlete_id !== userId) {
      return Response.json({ error: "You can only update your own goal." }, { status: 401, headers });
    }
    if (typeof pactId !== "string" || !UUID.test(pactId) || typeof requirementId !== "string" || !UUID.test(requirementId)) {
      return Response.json({ error: "This update is unavailable. Refresh GymPact and try again." }, { status: 400, headers });
    }
    const admin = getAdminClient();
    const [{ data: pact, error: pactError }, { data: goal, error: goalError }] = await Promise.all([
      admin.from("pacts").select("id,start_date,end_date,active_at,status,timeframe,pact_participants(user_id)")
        .eq("id", pactId).eq("data_environment", environment).maybeSingle(),
      admin.from("pact_requirements").select("custom_tracking_method").eq("id", requirementId)
        .eq("pact_id", pactId).eq("requirement_type", "custom").maybeSingle(),
    ]);
    if (pactError || goalError) throw pactError || goalError;
    const unavailable = () => Response.json({ error: "This goal is not available for updates right now." }, { status: 409, headers });
    if (!pact || !goal || pact.status !== "active" || pact.timeframe !== "week" || !pact.active_at ||
        !pact.pact_participants?.some(member => member.user_id === userId)) return unavailable();
    const method = goal.custom_tracking_method ?? null;
    const today = getPactLocalDate(new Date());
    const { eligible } = getPactStepDates(pact);
    const params = { p_pact_id: pactId, p_requirement_id: requirementId, p_user_id: userId, p_environment: environment };
    if (method === null && action === "set-total") {
      if (typeof total !== "number" || !Number.isFinite(total) || total < 0) {
        return Response.json({ error: "Enter a total of zero or more." }, { status: 400, headers });
      }
      const { data: saved, error } = await admin.rpc("set_weekly_custom_goal_total", { ...params, p_amount: total });
      if (error) throw error;
      return saved ? Response.json({ total }, { headers }) : unavailable();
    }
    const actions = method === "daily" ? ["list", "mark", "undo"] : method === "weekly" ? ["list", "add-progress", "update-progress", "delete-progress"] : [];
    if (!actions.includes(action)) return Response.json({ error: "That action doesn’t match this goal’s tracking method." }, { status: 400, headers });
    if (action !== "list") {
      if (["mark", "undo", "add-progress"].includes(action) && (typeof date !== "string" || date > today || !eligible.includes(date))) {
        return Response.json({ error: "Choose an eligible pact day that isn’t in the future." }, { status: 400, headers });
      }
      if (["add-progress", "update-progress"].includes(action) && (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0)) {
        return Response.json({ error: "Enter an amount greater than zero." }, { status: 400, headers });
      }
      if (["update-progress", "delete-progress"].includes(action) && (typeof entryId !== "string" || !UUID.test(entryId))) {
        return Response.json({ error: "Choose an existing progress entry." }, { status: 400, headers });
      }
      const { data: saved, error } = await admin.rpc("update_weekly_custom_tracking", {
        ...params, p_action: action,
        p_date: ["mark", "undo", "add-progress"].includes(action) ? date : null,
        p_amount: ["add-progress", "update-progress"].includes(action) ? amount : null,
        p_entry_id: ["update-progress", "delete-progress"].includes(action) ? entryId : null,
      });
      if (error) throw error;
      if (!saved) return unavailable();
    }
    const table = method === "daily" ? "weekly_custom_goal_days" : "weekly_requirement_entries";
    const { data: entries, error } = await admin.from(table).select(method === "daily" ? "local_date" : "id,local_date,amount,created_at")
      .eq("pact_id", pactId).eq("requirement_id", requirementId).eq("user_id", userId).eq("data_environment", environment)
      .order("local_date", { ascending: false });
    if (error) throw error;
    return Response.json({ entries: entries ?? [], today, eligibleDates: eligible }, { headers });
  } catch (error) {
    console.error("weekly-custom-goal-total", error);
    return Response.json({ error: "Couldn’t save your goal progress. Please try again." }, { status: 500, headers });
  }
});
