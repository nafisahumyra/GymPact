const token = sessionStorage.getItem("gymPactSessionToken");
const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");
const athleteName = localStorage.getItem("currentUser") || "Athlete";
const dataEnvironment = "dev";
const state = { pact: null, weeklyCandidate: null, renewalCandidate: null, recentCustomRequirements: [], month: null, monthCandidate: null, workouts: [], trackers: [] };
let devCalendarDate = null;
let devCalendarPactId = null;
let devProgressParticipantId = athleteId;
let devProgressRequirementType = "workouts";
const $ = selector => document.querySelector(selector);
const html = (strings, ...values) => strings.reduce((result, string, index) => result + string + (values[index] ?? ""), "");
const escapeHtml = value => String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]);
const requirementName = requirement => { const type = typeof requirement === "string" ? requirement : requirement?.type; return type === "custom" ? requirement?.customName || "Custom goal" : ({ workouts: "Workouts", hiit: "HIIT sessions", steps: "Steps", pushups: "Pushups", pullups: "Pullups" })[type] || type; };
const formatDate = value => new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const formatLoggedAt = value => new Date(value).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const actionDialog = $("#preview-action-dialog");

function emptyPactCard({ title, date, action }) { return html`<button class="preview-empty-pact-card" type="button" data-${action} aria-label="Create ${escapeHtml(title.toLowerCase())} for ${escapeHtml(date)}. No pact set yet."><svg class="preview-empty-pact-border" aria-hidden="true"><rect x="1" y="1" width="calc(100% - 2px)" height="calc(100% - 2px)" rx="18"></rect></svg><span><strong>${escapeHtml(title)}</strong><span class="preview-empty-pact-date">${escapeHtml(date)}</span><span class="preview-empty-pact-status">No pact set yet</span></span><i aria-hidden="true"><span class="preview-empty-pact-plus-mark"></span></i></button>`; }

function gymPactDay(value) { const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(value)); const map = Object.fromEntries(parts.map(part => [part.type, part.value])); return `${map.year}-${map.month}-${map.day}`; }
function weekStart(day) { const date = new Date(`${day}T00:00:00Z`); date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7)); return date.toISOString().slice(0, 10); }
function weeklyWorkoutStreak(workouts, target) { if (!target) return 0; const counts = new Map(); workouts.forEach(workout => { const key = weekStart(gymPactDay(workout.logged_at)); counts.set(key, (counts.get(key) || 0) + 1); }); let cursor = weekStart(gymPactDay(new Date())); let streak = 0; for (let index = 0; index < 104; index += 1) { if ((counts.get(cursor) || 0) >= target) streak += 1; else if (index > 0) break; const date = new Date(`${cursor}T00:00:00Z`); date.setUTCDate(date.getUTCDate() - 7); cursor = date.toISOString().slice(0, 10); } return streak; }
function measurements(workout) { if (Array.isArray(workout.measurements)) return workout.measurements.filter(item => Number(item?.amount) > 0).map(item => `${item.amount} ${item.unit}`); return Number(workout.duration_minutes) > 0 ? [`${workout.duration_minutes} minutes`] : []; }
function renderRequirements(requirements = []) { return requirements.map(requirement => { const total = Number(requirement.targetAmount || requirement.target_amount || 0); const complete = Number(requirement.completed || 0); const percent = total ? Math.min(100, (complete / total) * 100) : 0; return html`<div class="preview-requirement"><span>${escapeHtml(requirementName(requirement))}</span><strong>${complete.toLocaleString()} / ${total.toLocaleString()}${requirement.unit ? ` ${escapeHtml(requirement.unit)}` : ""}</strong><progress max="100" value="${percent}"></progress></div>`; }).join(""); }

function renderHome() {
  $("#preview-greeting").textContent = `Hi, ${athleteName}`;
  const pact = state.pact; const own = pact?.progress?.find(person => person.userId === athleteId);
  $("#preview-week-summary").innerHTML = pact?.status === "active" && own ? html`<article class="preview-card"><h4>${formatDate(pact.startDate)} – ${formatDate(pact.endDate)}</h4>${renderRequirements(own.requirements)}<button class="preview-inline-action" data-open-weekly-comparison type="button">Open weekly Pact →</button></article>` : pact?.status === "pending" ? html`<article class="preview-card"><h4>Weekly pact pending</h4><p>${formatDate(pact.startDate)} – ${formatDate(pact.endDate)}</p><button class="preview-inline-action" data-preview-tab="pacts" type="button">View Pact →</button></article>` : emptyPactCard({ title: "Weekly pact", date: state.weeklyCandidate ? `${formatDate(state.weeklyCandidate.startDate)} – ${formatDate(state.weeklyCandidate.endDate)}` : "Upcoming week", action: "create-weekly-pact" });
  const month = state.month;
  const candidateLabel = state.monthCandidate?.candidateLabel || new Intl.DateTimeFormat(undefined, { timeZone: "America/New_York", month: "long", year: "numeric" }).format(new Date());
  $("#preview-month-summary").innerHTML = month ? html`<article class="preview-card"><h4>${escapeHtml(month.monthLabel)}</h4><p>${escapeHtml(month.status === "pending" ? "Pending" : month.status === "completed" ? "Pact complete" : month.status === "active" ? "In progress" : "Upcoming")}</p><button class="preview-inline-action" data-open-monthly-journey type="button">Open monthly Pact →</button></article>` : emptyPactCard({ title: "Monthly pact", date: candidateLabel, action: "create-monthly-pact" });
  const reminder = pact?.status === "active" ? `Weekly Pact ends ${formatDate(pact.endDate)}.` : month?.status === "active" ? `Month Pact ends ${formatDate(month.monthEnd)}.` : "";
  $("#preview-reminders").innerHTML = reminder ? `<div class="preview-reminder">${escapeHtml(reminder)}</div>` : "";
}
function renderActivity() {
  const container = $("#preview-activity");
  if (!state.workouts.length) { container.innerHTML = '<article class="preview-empty"><h4>No activity yet</h4><button class="preview-inline-action" data-open-workout type="button">+ Log workout</button></article>'; return; }
  container.innerHTML = "";
  state.workouts.forEach(workout => { const card = document.createElement("article"); const muscles = (() => { try { return JSON.parse(workout.muscles).join(" · "); } catch { return workout.muscles || "Workout"; } })(); const detail = [workout.activity_name || muscles, ...measurements(workout)].join(" · "); card.className = "preview-activity-card"; card.innerHTML = html`<div><strong>${escapeHtml(workout.athlete_name || "Athlete")}</strong><h3>${escapeHtml(detail)}</h3><p class="preview-activity-meta">${escapeHtml(formatLoggedAt(workout.logged_at))}</p>${workout.notes ? `<p class="preview-activity-meta">${escapeHtml(workout.notes)}</p>` : ""}</div>`; if (workout.photo_url) { const image = new Image(); image.className = "preview-photo"; image.src = workout.photo_url; image.alt = "Workout proof"; image.addEventListener("click", () => openPhoto(image.src)); card.appendChild(image); } container.appendChild(card); });
}
function trackerUnit(tracker) { return tracker.unit || "reps"; }
function trackerAction(tracker) { return `Log ${tracker.exerciseName}`; }
function renderProgress() {
  const pactContainer = $("#preview-pact-progress");
  pactContainer.innerHTML = state.pact?.status === "active" ? state.pact.progress.map(person => html`<article class="preview-progress-person"><h4>${escapeHtml(person.displayName)}</h4>${renderRequirements(person.requirements)}</article>`).join("") : '<article class="preview-empty"><h4>No active Pact</h4></article>';
  const trackerContainer = $("#preview-trackers");
  trackerContainer.innerHTML = state.trackers.length ? state.trackers.map((tracker, index) => { const total = tracker.totalReps; const target = tracker.targetReps; return html`<article class="preview-tracker"><div class="preview-tracker-head"><div><h4>${escapeHtml(tracker.exerciseName)}</h4><p>${Number(total || 0).toLocaleString()} / ${Number(target || 0).toLocaleString()} ${escapeHtml(trackerUnit(tracker))}</p></div><button class="preview-inline-action" type="button" data-log-tracker="${index}">${escapeHtml(trackerAction(tracker))}</button></div><progress max="100" value="${target ? Math.min(100, total / target * 100) : 0}"></progress></article>`; }).join("") : '<article class="preview-empty"><h4>No tracker</h4></article>';
  trackerContainer.insertAdjacentHTML("beforeend", '<button class="preview-secondary-action" type="button" data-add-tracker>+ Add tracker</button>');
  const ownWorkouts = state.workouts.filter(workout => workout.user_id === athleteId); const weeklyGoal = state.pact?.requirements?.find(item => item.type === "workouts")?.targetAmount; const streak = weeklyWorkoutStreak(ownWorkouts, weeklyGoal);
  $("#preview-lifetime").innerHTML = html`<div class="preview-stat"><span>Lifetime workouts</span><strong>${ownWorkouts.length}</strong></div><div class="preview-stat"><span>Successful weeks</span><strong>${weeklyGoal ? `${streak} ${streak === 1 ? "week" : "weeks"}` : "—"}</strong></div>`;
}
function renderPacts() {
  const pending = state.pact;
  if (pending?.status === "pending" && pending.timeframe === "week" && pending.createdBy !== athleteId) {
    $("#preview-weekly-pact").replaceChildren(window.GymPactWeeklyRequest.create(pending, athleteId, {
      onAccept: card => respondToDevWeeklyRequest("accept-pact", pending, card),
      onDecline: card => respondToDevWeeklyRequest("decline-pact", pending, card)
    }));
    renderMonthlyPact();
    return;
  }
  const pact = state.pact; const renewal = state.renewalCandidate; const dismissed = renewal && sessionStorage.getItem(`gymPactWeeklyRenewalDeferred:dev:${athleteId}:${renewal.id}`); const renewalCopy = renewal && !dismissed ? html`<article class="preview-card"><h4>${renewal.result === "both_completed" ? "Weekly pact complete" : "Weekly pact ended"}</h4><p>${formatDate(renewal.startDate)} – ${formatDate(renewal.endDate)}</p>${(renewal.results || []).map(person => `<p><strong>${escapeHtml(person.userId === athleteId ? "You" : person.displayName)}</strong><br>${(person.requirements || []).map(requirement => `${escapeHtml(requirementName(requirement.type))} ${Number(requirement.completed || 0)}/${Number(requirement.targetAmount || 0)}`).join(" · ")}</p>`).join("")}<button class="preview-primary" type="button" data-renew-weekly-pact>Plan next week</button><button class="preview-inline-action" type="button" data-dismiss-weekly-renewal>Not now</button></article>` : ""; const canAcceptWeekly = pact?.status === "pending" && pact.createdBy !== athleteId; $("#preview-weekly-pact").innerHTML = pact ? html`<article class="preview-card"><h3>${pact.status === "active" ? "Active weekly Pact" : "Weekly Pact"}</h3><p>${formatDate(pact.startDate)} – ${formatDate(pact.endDate)}</p>${pact.progress ? pact.progress.map(person => `<h4>${escapeHtml(person.displayName)}</h4>${renderRequirements(person.requirements)}`).join("") : renderRequirements(pact.requirements)}<p><strong>Consequence</strong><br>${escapeHtml(pact.wagerDescription || "—")}</p>${canAcceptWeekly ? `<p class="preview-reminder">${escapeHtml(pact.creatorInitials ? `Your partner signed · ${pact.creatorInitials}` : "Your partner signed")}</p><button class="preview-primary" type="button" data-accept-weekly-pact>Sign & accept</button>` : ""}</article>` : `${renewalCopy}<article class="preview-empty"><h4>No weekly Pact</h4><button class="preview-primary" type="button" data-create-weekly-pact>+ Create weekly Pact</button></article>`;
  renderMonthlyPact();
}

async function respondToDevWeeklyRequest(action, pact, card) {
  if (state.pact?.id !== pact.id || card.querySelector("button:disabled")) return;
  const input = card.querySelector("[data-pending-pact-initials]");
  const error = card.querySelector("[data-pending-pact-signature-error]");
  const initials = input.value.trim().toUpperCase();
  if (action === "accept-pact" && !initials) {
    error.textContent = "Add your initials to sign and accept.";
    input.focus();
    return;
  }
  const buttons = card.querySelectorAll("button");
  buttons.forEach(button => { button.disabled = true; });
  error.textContent = "";
  try {
    const result = await GymPactSupabase.getClient().functions.invoke(action, { body: { sessionToken: token, pactId: pact.id, athleteId, initials, dataEnvironment } });
    if (result.error || result.data?.error) throw new Error(result.data?.error || "Couldn’t update that weekly Pact.");
    await loadPreview();
  } catch (failure) {
    error.textContent = failure.message || "Couldn’t update that weekly Pact.";
    buttons.forEach(button => { button.disabled = false; });
  }
}

function renderMonthlyPact({ reopenDate } = {}) {
  window.GymPactCheckinCalendar.close();
  const month = state.month;
  const pending = month?.status === "pending";
  const canSign = pending && month.recipientId === athleteId;
  const waiting = pending && month.createdBy === athleteId;
  const recipient = month?.participants?.find(person => person.userId === month.recipientId)?.displayName;
  const response = recipient ? `Waiting for ${recipient}’s response.` : "Waiting for your partner’s response.";
  $("#preview-monthly-pact").innerHTML = month ? html`<article class="preview-card"><h3>${escapeHtml(month.monthLabel)}</h3><p>${pending ? "Pending" : escapeHtml(month.status)}</p>${(month.commitments || []).map(commitment => `<div class="preview-requirement"><span>${escapeHtml(commitment.displayName || "Athlete")}</span>${pending ? "" : `<strong>${commitment.completedAt ? "✓ Achieved" : "In progress"}</strong>`}<span>${escapeHtml(commitment.goal)}</span></div>`).join("")}<p><strong>Shared consequence</strong><br>${escapeHtml(month.consequence)}</p>${waiting ? `<p class="preview-reminder">${escapeHtml(response)}</p>` : ""}${canSign ? '<button class="preview-primary" type="button" data-sign-monthly-pact>Review & sign</button>' : ""}</article>` : '<article class="preview-empty"><h4>No Month Pact</h4><button class="preview-primary" type="button" data-create-monthly-pact>+ Create monthly Pact</button></article>';
  if (month && ["active", "completed", "failed"].includes(month.status)) {
    const today = gymPactDay(new Date());
    if (devCalendarPactId !== month.id) {
      devCalendarPactId = month.id;
      devCalendarDate = month.status === "active" && today >= month.monthStart && today <= month.monthEnd
        ? today : month.checkins?.map(entry => entry.date).sort().at(-1) || month.monthStart;
    }
    const card = $("#preview-monthly-pact .preview-card");
    const calendar = document.createElement("div");
    card.children[1].after(calendar);
    window.GymPactCheckinCalendar.render(month, calendar, {
      today, viewerId: athleteId, selectedDate: devCalendarDate, reopen: Boolean(reopenDate && reopenDate === devCalendarDate),
      formatDate,
      onSelect: date => { devCalendarDate = date; },
      onAdd: (date, pactId) => openDevMonthlyCheckin(date, { fromCalendar: true, pactId })
    });
  }
}

function openDevMonthlyJourney() {
  const month = state.month; if (!month) return;
  if (month.status === "pending") {
    showTab("pacts");
    document.querySelector('[data-pact-view="monthly"]').click();
    return;
  }
  const screen = $("#preview-monthly-detail"); const ownId = athleteId; let selectedId = ownId;
  const formatJourneyDate = date => new Date(`${date}T12:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const render = () => {
    const commitments = month.commitments || []; const selected = commitments.find(item => item.userId === selectedId) || commitments.find(item => item.userId === ownId) || commitments[0]; if (!selected) return;
    selectedId = selected.userId; const own = selectedId === ownId; const today = gymPactDay(new Date()); const mayAdd = own && month.status === "active" && today >= month.monthStart && today <= month.monthEnd;
    const numeric = selected.trackingMode === "track" && Number.isFinite(Number(selected.target)) && Number(selected.target) > 0 && String(selected.unit || "").trim();
    const reported = Number(selected.reportedProgress ?? 0); const target = Number(selected.target); const progressLabel = selected.goalType === "cumulative" ? "Progress" : "Current best";
    const entries = [...(month.checkins || [])].filter(item => item.userId === selectedId).sort((a,b) => `${b.date}|${b.createdAt || ""}|${b.id || ""}`.localeCompare(`${a.date}|${a.createdAt || ""}|${a.id || ""}`));
    const [monthName, year] = String(month.monthLabel || "").split(/\s+(?=\d{4}$)/); const people = commitments.map(item => `<button type="button" aria-pressed="${item.userId === selectedId}" data-journey-person="${escapeHtml(item.userId)}">${escapeHtml(item.userId === ownId ? "You" : item.displayName)}</button>`).join("");
    const rows = entries.map((entry,index) => `<li class="journey-event${index === 0 ? " is-latest" : ""}${entry.entryKind === "progress" ? " is-progress" : ""}"><span class="journey-dot" aria-hidden="true"></span><time datetime="${escapeHtml(entry.date)}">${escapeHtml(formatJourneyDate(entry.date))}</time><p>${escapeHtml(entry.body)}</p>${entry.entryKind === "progress" && entry.note ? `<p class="journey-entry-note">${escapeHtml(entry.note)}</p>` : ""}</li>`).join("");
    const progress = numeric ? `<div class="journey-progress"><div class="journey-progress-meta"><span>${progressLabel}</span><strong>${reported.toLocaleString()} <i>/ ${target.toLocaleString()} ${escapeHtml(selected.unit)}</i></strong></div><div class="journey-progress-track" role="progressbar" aria-label="${progressLabel}: ${reported.toLocaleString()} of ${target.toLocaleString()} ${escapeHtml(selected.unit)}" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${reported}"><span style="width:${Math.max(0,Math.min(100,reported / target * 100))}%"></span></div>${mayAdd ? '<button type="button" class="journey-update" data-update-dev-monthly-progress>Update</button>' : ""}</div>` : "";
    screen.innerHTML = html`<button class="journey-back" type="button" data-close-monthly-journey>← Home</button><header class="journey-top"><span></span><h2>${escapeHtml(monthName || month.monthLabel)}${year ? ` <span>${escapeHtml(year)}</span>` : ""}</h2></header><div class="journey-people" role="group" aria-label="Whose goal and journey">${people}</div><section class="journey-goal"><div class="journey-goal-meta"><span>${escapeHtml(own ? "Your goal" : `${selected.displayName}’s goal`)}</span><span class="journey-goal-status${selected.completedAt ? " achieved" : ""}">${selected.completedAt ? "Achieved" : "In progress"}</span></div><p>${escapeHtml(selected.goal)}</p>${progress}</section><section><header class="journey-head"><h3>Journey</h3>${mayAdd ? '<button type="button" class="journey-add" data-add-dev-monthly-checkin>＋ Add check-in</button>' : ""}</header><ol class="journey-timeline" aria-label="Monthly check-ins">${rows}<li class="journey-event is-start"><span class="journey-dot" aria-hidden="true"></span><time datetime="${escapeHtml(month.monthStart)}">${escapeHtml(formatJourneyDate(month.monthStart))}</time><p>Challenge started</p></li></ol></section><section class="journey-consequence"><div><small>Shared consequence</small><p>${escapeHtml(month.consequence)}</p></div></section>`;
    screen.querySelectorAll("[data-journey-person]").forEach(button => button.addEventListener("click", () => { selectedId = button.dataset.journeyPerson; render(); }));
    screen.querySelector("[data-close-monthly-journey]").addEventListener("click", () => showTab("home"));
    screen.querySelector("[data-add-dev-monthly-checkin]")?.addEventListener("click", () => openDevMonthlyCheckin());
    screen.querySelector("[data-update-dev-monthly-progress]")?.addEventListener("click", () => openDevMonthlyProgressUpdate(selected));
  };
  render(); showTab("monthly-detail");
}

function openDevWeeklyComparison() {
  const pact = state.pact;
  if (!pact?.progress?.length) return;
  const screen = $("#preview-weekly-detail");
  const participants = [...pact.progress].sort((a, b) => a.userId === athleteId ? -1 : b.userId === athleteId ? 1 : 0).slice(0, 2);
  const start = new Date(`${pact.startDate}T12:00:00`); const end = new Date(`${pact.endDate}T12:00:00`);
  const range = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear() ? `${start.toLocaleDateString(undefined, { month: "short" })} ${start.getDate()}–${end.getDate()}, ${end.getFullYear()}` : `${formatDate(pact.startDate)}–${formatDate(pact.endDate)}, ${end.getFullYear()}`;
  const definitions = participants[0]?.requirements || [];
  const person = (participant, definition, index) => {
    const key = definition.progressKey || definition.type; const requirement = (participant.requirements || []).find(item => (item.progressKey || item.type) === key); const completed = Number(requirement?.completed || 0); const target = Number(requirement?.targetAmount || 0); const percent = target > 0 ? Math.max(0, Math.min(100, completed / target * 100)) : 0; const own = participant.userId === athleteId;
    const valueClass = definition.type === "steps" ? " is-steps" : "";
    const graphic = definition.type === "workouts" && target > 0 && target <= 12 ? `<div class="preview-weekly-segments" role="img" aria-label="${Math.min(Math.max(0, Math.floor(completed)), target)} of ${target} complete">${Array.from({ length: target }, (_, item) => `<b class="${item >= Math.min(Math.max(0, Math.floor(completed)), target) ? "is-empty" : ""}"></b>`).join("")}</div>` : `<div class="preview-weekly-bar" role="progressbar" aria-label="${escapeHtml(participant.displayName)} ${escapeHtml(requirementName(definition))}" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${completed}"><span style="width:${percent}%"></span></div>`;
    return `<div class="preview-weekly-person ${own ? "is-you" : "is-partner"}" aria-label="${escapeHtml(participant.displayName)}: ${completed.toLocaleString()} of ${target.toLocaleString()} ${escapeHtml(requirementName(definition))}"><div class="preview-weekly-value${valueClass}"><strong>${completed.toLocaleString()}</strong><span>/ ${target.toLocaleString()}${definition.unit ? ` ${escapeHtml(definition.unit)}` : ""}</span></div>${graphic}</div>`;
  };
  const metrics = definitions.map(definition => `<section class="preview-weekly-metric"><h3>${escapeHtml(requirementName(definition))}</h3><div class="preview-weekly-columns">${participants.map((participant, index) => person(participant, definition, index)).join("")}</div></section>`).join("");
  const reward = pact.wagerType === "reward"; const wagerIcon = reward ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="2"></rect><path d="M12 8v13M3 12h18M12 8H8.5a2.5 2.5 0 1 1 2.5-2.5V8Zm0 0h3.5A2.5 2.5 0 1 0 13 5.5V8Z"></path></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4m0 0c4-3 7 3 14 0v10c-7 3-10-3-14 0"></path></svg>';
  screen.innerHTML = html`<button class="preview-weekly-back" type="button" data-close-weekly-comparison>‹ Home</button><h2>Pact progress</h2><p class="preview-weekly-dates">${escapeHtml(range)}</p><div class="preview-weekly-legend">${participants.map((participant, index) => `<span class="${participant.userId === athleteId ? "is-you" : "is-partner"}"><i aria-hidden="true"></i>${escapeHtml(participant.displayName || `Athlete ${index + 1}`)}${participant.userId === athleteId ? " <small>· You</small>" : ""}</span>`).join("")}</div>${metrics}<section class="preview-weekly-wager ${reward ? "is-reward" : "is-consequence"}"><span class="preview-weekly-wager-icon">${wagerIcon}</span><div><span>Wager <small>${reward ? "Reward" : "Consequence"}</small></span><p>${escapeHtml(pact.wagerDescription || "Not set.")}</p></div></section>`;
  screen.querySelector("[data-close-weekly-comparison]").addEventListener("click", () => showTab("home"));
  showTab("weekly-detail");
}

function openDevMonthlyCheckin(selectedDate, { fromCalendar = false, pactId } = {}) {
  const month = state.month;
  const today = gymPactDay(new Date());
  const date = selectedDate || today;
  if (!month || month.status !== "active" || date < month.monthStart || date > month.monthEnd || date > today || fromCalendar && month.id !== pactId) return;
  const existing = !fromCalendar && (month.checkins || []).filter(item => item.userId === athleteId && item.date === date && item.entryKind !== "progress").sort((a,b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))[0];
  openDialog(`<form class="preview-modal" id="preview-monthly-checkin-form"><div class="preview-modal-head"><h3>${fromCalendar ? `Check-in · ${escapeHtml(formatDate(date))}` : "Today’s check-in"}</h3><button type="button" data-close-dialog>Cancel</button></div><label for="preview-monthly-checkin-text">What did you complete?<textarea id="preview-monthly-checkin-text" required maxlength="1000" rows="3" placeholder="Write a short check-in">${escapeHtml(existing?.body || "")}</textarea></label><p class="preview-form-error" aria-live="polite"></p><div class="preview-modal-actions"><button type="button" data-close-dialog>Cancel</button><button class="preview-primary" type="submit">${existing ? "Save changes" : "Save check-in"}</button></div></form>`);
  if (fromCalendar) $("#preview-monthly-checkin-text").focus();
  $("#preview-monthly-checkin-form").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const body = $("#preview-monthly-checkin-text").value.trim();
    const error = form.querySelector(".preview-form-error");
    const save = form.querySelector("[type=submit]");
    if (save.disabled) return;
    if (!body) { error.textContent = "Write a short check-in first."; return; }
    save.disabled = true;
    try {
      const result = await GymPactSupabase.getClient().functions.invoke("monthly-pacts", { body: { action: "checkin", pactId: month.id, sessionToken: token, userId: athleteId, date, body, append: fromCalendar, dataEnvironment } });
      if (result.error || result.data?.error) throw new Error(result.data?.error || "Couldn’t save that check-in.");
      closeActionDialog();
      await loadPreview();
      if (fromCalendar && state.month?.id === month.id) renderMonthlyPact({ reopenDate: date });
      else if (!fromCalendar) openDevMonthlyJourney();
    } catch (failure) { error.textContent = failure.message || "Couldn’t save that check-in."; }
    finally { save.disabled = false; }
  });
}

function openDevMonthlyProgressUpdate(commitment) {
  const month = state.month; const today = gymPactDay(new Date());
  if (!month || commitment?.userId !== athleteId || commitment?.trackingMode !== "track" || commitment.completedAt || month.status !== "active" || today < month.monthStart || today > month.monthEnd) return;
  const label = commitment.goalType === "cumulative" ? "Progress" : "Current best";
  openDialog(`<form class="preview-modal" id="preview-monthly-progress-form"><div class="preview-modal-head"><h3>Update ${escapeHtml(label.toLowerCase())}</h3><button type="button" data-close-dialog>Cancel</button></div><label>${escapeHtml(label)} · ${escapeHtml(commitment.unit)}<input id="preview-monthly-progress-value" required inputmode="decimal" min="0" step="any" type="number" value="${escapeHtml(String(commitment.reportedProgress ?? 0))}"></label><label>Note <span class="preview-optional">optional</span><textarea id="preview-monthly-progress-note" maxlength="1000" rows="3" placeholder="How did it go?"></textarea></label><p class="preview-form-error" aria-live="polite"></p><div class="preview-modal-actions"><button type="button" data-close-dialog>Cancel</button><button class="preview-primary" type="submit">Save update</button></div></form>`);
  $("#preview-monthly-progress-form").addEventListener("submit", async event => { event.preventDefault(); const form = event.currentTarget; const value = Number($("#preview-monthly-progress-value").value); const note = $("#preview-monthly-progress-note").value.trim(); const error = form.querySelector(".preview-form-error"); const save = form.querySelector("button[type=submit]"); if (!Number.isFinite(value) || value < 0) { error.textContent = "Enter a finite value of zero or more."; return; } save.disabled = true; try { const result = await GymPactSupabase.getClient().functions.invoke("monthly-pacts", { body: { action: "progress", pactId: month.id, sessionToken: token, userId: athleteId, reportedProgress: value, note, dataEnvironment } }); if (result.error || result.data?.error) throw new Error(result.data?.error || "Couldn’t save that progress update."); closeActionDialog(); await loadPreview(); openDevMonthlyJourney(); } catch (saveError) { error.textContent = saveError?.message || "Couldn’t save that progress update."; } finally { save.disabled = false; } });
}

function closeActionDialog() { if (actionDialog.open) actionDialog.close(); }
function openDialog(content) { actionDialog.innerHTML = content; actionDialog.showModal(); actionDialog.querySelectorAll("[data-close-dialog]").forEach(button => button.addEventListener("click", closeActionDialog)); }
function openTrackerChooser() { openDialog(`<form method="dialog" class="preview-modal"><div class="preview-modal-head"><h3>Add tracker</h3><button type="button" data-close-dialog>Cancel</button></div><p>Choose what you want to track.</p><div class="preview-choice-list"><button type="button" data-tracker-kind="Pushups">Pushups</button><button type="button" data-tracker-kind="Pullups">Pullups</button><button type="button" data-tracker-kind="Custom">Create my own</button></div></form>`); actionDialog.querySelectorAll("[data-tracker-kind]").forEach(button => button.addEventListener("click", () => openTrackerSetup(button.dataset.trackerKind))); }
function openTrackerSetup(kind) {
  const custom = kind === "Custom";
  openDialog(`<form class="preview-modal" id="preview-tracker-form"><div class="preview-modal-head"><h3>${custom ? "Create tracker" : `Track ${kind}`}</h3><button type="button" data-close-dialog>Cancel</button></div>${custom ? '<label>Name<input required name="name" maxlength="48" placeholder="e.g. Plank"></label><label>Unit<input required name="unit" maxlength="20" placeholder="e.g. seconds"></label>' : ""}<label>Target ${custom ? "amount" : "reps"}<input required name="target" inputmode="numeric" min="1" step="1" type="number"></label><p class="preview-form-error" aria-live="polite"></p><div class="preview-modal-actions"><button type="button" data-close-dialog>Cancel</button><button class="preview-primary" type="submit">Save tracker</button></div></form>`);
  $("#preview-tracker-form").addEventListener("submit", async event => { event.preventDefault(); const form = new FormData(event.currentTarget); const target = Number(form.get("target")); const error = event.currentTarget.querySelector(".preview-form-error"); if (!Number.isInteger(target) || target <= 0) { error.textContent = "Enter a whole-number target."; return; } const exerciseName = custom ? String(form.get("name") || "").trim() : kind; const unit = custom ? String(form.get("unit") || "").trim() : "reps"; if (!exerciseName || !unit) { error.textContent = "Complete each field."; return; } const result = await GymPactSupabase.getClient().functions.invoke("save-exercise-goal", { body: { sessionToken: token, userId: athleteId, exerciseName, targetReps: target, unit, reset: false, dataEnvironment } }); if (result.error || result.data?.error) { error.textContent = result.data?.error || "Couldn’t save that tracker."; return; } closeActionDialog(); await loadPreview(); showTab("progress"); });
}
function openTrackerLog(index) { const tracker = state.trackers[index]; if (!tracker) return; const unit = trackerUnit(tracker); openDialog(`<form class="preview-modal" id="preview-tracker-log-form"><div class="preview-modal-head"><h3>${escapeHtml(trackerAction(tracker))}</h3><button type="button" data-close-dialog>Cancel</button></div><label>${escapeHtml(unit)}<input required name="amount" inputmode="numeric" min="1" step="1" type="number" autofocus></label><p class="preview-form-error" aria-live="polite"></p><div class="preview-modal-actions"><button type="button" data-close-dialog>Cancel</button><button class="preview-primary" type="submit">Save</button></div></form>`); $("#preview-tracker-log-form").addEventListener("submit", async event => { event.preventDefault(); const amount = Number(new FormData(event.currentTarget).get("amount")); const error = event.currentTarget.querySelector(".preview-form-error"); if (!Number.isInteger(amount) || amount <= 0) { error.textContent = `Enter a whole number of ${unit}.`; return; } const result = await GymPactSupabase.getClient().functions.invoke("log-exercise-set", { body: { sessionToken: token, userId: athleteId, exerciseName: tracker.exerciseName, reps: amount, dataEnvironment } }); if (result.error || result.data?.error) { error.textContent = result.data?.error || "Couldn’t save progress."; return; } closeActionDialog(); await loadPreview(); showTab("progress"); }); }
function openWorkout() { openDialog(`<form class="preview-modal" id="preview-workout-form"><div class="preview-modal-head"><h3>Log workout</h3><button type="button" data-close-dialog>Cancel</button></div><label>Workout<select name="muscle"><option>Workout</option><option>HIIT</option><option>Pushups</option><option>Pullups</option></select></label><div class="preview-form-grid"><label>Amount<input required name="amount" inputmode="decimal" min="1" type="number"></label><label>Unit<select name="unit"><option>minutes</option><option>reps</option><option>miles</option></select></label></div><label>Notes <span class="preview-optional">optional</span><textarea name="notes" rows="2"></textarea></label><label>Proof photo<input required name="photo" accept="image/*" type="file"></label><p class="preview-form-error" aria-live="polite"></p><div class="preview-modal-actions"><button type="button" data-close-dialog>Cancel</button><button class="preview-primary" type="submit">Save workout</button></div></form>`); $("#preview-workout-form").addEventListener("submit", async event => { event.preventDefault(); const form = new FormData(event.currentTarget); const amount = Number(form.get("amount")); const photo = form.get("photo"); const error = event.currentTarget.querySelector(".preview-form-error"); if (!(photo instanceof File) || !photo.size || amount <= 0) { error.textContent = "Add an amount and proof photo."; return; } const workoutForm = new FormData(); const muscle = String(form.get("muscle")); workoutForm.append("sessionToken", token); workoutForm.append("userId", athleteId); workoutForm.append("dataEnvironment", dataEnvironment); workoutForm.append("muscles", JSON.stringify([muscle])); workoutForm.append("activityName", muscle); workoutForm.append("measurements", JSON.stringify([{ amount, unit: String(form.get("unit")) }])); workoutForm.append("notes", String(form.get("notes") || "")); workoutForm.append("photo", photo, photo.name || "workout-proof.jpg"); const result = await GymPactSupabase.getClient().functions.invoke("create-workout", { body: workoutForm }); if (result.error || result.data?.error) { error.textContent = result.data?.error || "Couldn’t save workout."; return; } closeActionDialog(); await loadPreview(); showTab("activity"); }); }
function addDevDays(startDate, endDate) {
  const days = [];
  for (let date = new Date(`${startDate}T12:00:00Z`); date <= new Date(`${endDate}T12:00:00Z`); date.setUTCDate(date.getUTCDate() + 1)) days.push(date.toISOString().slice(0, 10));
  return days.slice(-7);
}
function openWeeklyPact({ renewal = false } = {}) { if (!window.GymPactWeeklyWizard || !state.weeklyCandidate) return; const previous = renewal ? state.renewalCandidate : null; window.GymPactWeeklyWizard.open({ mode: renewal ? "renewal" : "new", partnerName: previous?.partnerName || state.weeklyCandidate.partnerName, startDate: state.weeklyCandidate.startDate, endDate: state.weeklyCandidate.endDate, initialRequirements: previous?.requirements || [], previousRequirements: state.renewalCandidate?.requirements || [], previousResults: state.renewalCandidate?.results || [], viewerId: athleteId, recentCustomRequirements: state.recentCustomRequirements || [], onSubmit: async values => { const result = await GymPactSupabase.getClient().functions.invoke("create-pact", { body: { sessionToken: token, createdBy: athleteId, timeframe: "week", dataEnvironment, ...values } }); if (result.error || result.data?.error) throw new Error(result.data?.error || "Couldn’t create the Dev Pact."); await loadPreview(); showTab("pacts"); } }); }
function openDevWeeklyAccept() { const pact = state.pact; if (!pact || pact.status !== "pending" || pact.createdBy === athleteId) return; openDialog(`<form class="preview-modal" id="preview-weekly-accept-form"><div class="preview-modal-head"><h3>Sign & accept</h3><button type="button" data-close-dialog>Cancel</button></div><p>${escapeHtml(pact.creatorInitials ? `Your partner signed · ${pact.creatorInitials}` : "Your partner signed")}</p><label>Your initials<input required maxlength="6" name="initials" placeholder="Initials" autocapitalize="characters" autocomplete="off" spellcheck="false"></label><p class="preview-form-error" aria-live="polite"></p><div class="preview-modal-actions"><button type="button" data-close-dialog>Cancel</button><button class="preview-primary" type="submit">Sign & accept</button></div></form>`); const form = $("#preview-weekly-accept-form"); form.elements.initials.addEventListener("input", () => { form.elements.initials.value = form.elements.initials.value.toUpperCase(); }); form.addEventListener("submit", async event => { event.preventDefault(); const initials = String(form.elements.initials.value || "").trim().toUpperCase(); const error = form.querySelector(".preview-form-error"); if (!initials) { error.textContent = "Add your initials to sign and accept."; return; } const submit = form.querySelector("button[type=submit]"); submit.disabled = true; const result = await GymPactSupabase.getClient().functions.invoke("accept-pact", { body: { sessionToken: token, pactId: pact.id, athleteId, initials, dataEnvironment } }); if (result.error || result.data?.error) { error.textContent = result.data?.error || "Couldn’t accept that weekly Pact."; submit.disabled = false; return; } closeActionDialog(); await loadPreview(); showTab("pacts"); }); }
function openMonthlyPactWizard(mode = "create") { if (!window.GymPactMonthlyWizard) return; const month = state.month; const sender = month?.commitments?.find(item => item.userId === month.createdBy); const options = mode === "accept" ? { mode, monthStart: month.monthStart, monthLabel: month.monthLabel, partnerName: sender?.displayName || "Your partner", partnerGoal: sender?.goal || "", consequence: month.consequence } : { mode, monthStart: state.monthCandidate?.candidateMonth, monthLabel: state.monthCandidate?.candidateLabel || "Upcoming month", partnerName: state.monthCandidate?.partner?.displayName || "Your Pact partner" }; window.GymPactMonthlyWizard.open({ ...options, onSubmit: async values => { const action = mode === "accept" ? "sign" : "create"; const body = mode === "accept" ? { action, pactId: month.id, sessionToken: token, userId: athleteId, dataEnvironment, ...values } : { action, sessionToken: token, userId: athleteId, dataEnvironment, ...values }; const result = await GymPactSupabase.getClient().functions.invoke("monthly-pacts", { body }); if (result.error || result.data?.error) throw new Error(result.data?.error || "Couldn’t save the Dev Month Pact."); await loadPreview(); showTab("pacts"); document.querySelector('[data-pact-view="monthly"]').click(); } }); }
function openPhoto(src) { const dialog = $("#preview-photo-dialog"); dialog.querySelector("img").src = src; dialog.showModal(); }
$("#preview-photo-dialog button").addEventListener("click", () => $("#preview-photo-dialog").close()); $("#preview-photo-dialog").addEventListener("click", event => { if (event.target === $("#preview-photo-dialog")) event.currentTarget.close(); }); actionDialog.addEventListener("click", event => { if (event.target === actionDialog) closeActionDialog(); });
function showTab(tab) { window.GymPactCheckinCalendar.close(); document.querySelectorAll("[data-preview-screen]").forEach(screen => { const active = screen.dataset.previewScreen === tab; screen.hidden = !active; screen.classList.toggle("is-active", active); }); document.querySelectorAll(".preview-nav [data-preview-tab]").forEach(button => button.classList.toggle("is-active", button.dataset.previewTab === tab)); $("#preview-main").scrollTo?.({ top: 0, behavior: "instant" }); }
document.addEventListener("click", event => { const tab = event.target.closest("[data-preview-tab]"); if (tab) showTab(tab.dataset.previewTab); if (event.target.closest("[data-open-weekly-comparison]")) openDevWeeklyComparison(); if (event.target.closest("[data-open-monthly-journey]")) openDevMonthlyJourney(); if (event.target.closest("[data-open-workout]")) openWorkout(); if (event.target.closest("[data-add-tracker]")) openTrackerChooser(); if (event.target.closest("[data-create-weekly-pact]")) openWeeklyPact(); if (event.target.closest("[data-accept-weekly-pact]")) openDevWeeklyAccept(); if (event.target.closest("[data-renew-weekly-pact]")) openWeeklyPact({ renewal: true }); if (event.target.closest("[data-dismiss-weekly-renewal]") && state.renewalCandidate) { sessionStorage.setItem(`gymPactWeeklyRenewalDeferred:dev:${athleteId}:${state.renewalCandidate.id}`, "1"); renderPacts(); } if (event.target.closest("[data-create-monthly-pact]")) openMonthlyPactWizard(); if (event.target.closest("[data-sign-monthly-pact]")) openMonthlyPactWizard("accept"); const log = event.target.closest("[data-log-tracker]"); if (log) openTrackerLog(Number(log.dataset.logTracker)); if (event.target.closest("[data-reset-dev]")) resetDevData(); });
document.querySelectorAll("[data-pact-view]").forEach(button => button.addEventListener("click", () => { window.GymPactCheckinCalendar.close(); document.querySelectorAll("[data-pact-view]").forEach(item => item.classList.toggle("is-active", item === button)); $("#preview-weekly-pact").hidden = button.dataset.pactView !== "weekly"; $("#preview-monthly-pact").hidden = button.dataset.pactView !== "monthly"; }));
async function resetDevData() { if (!window.confirm("Reset Dev test data? This permanently deletes Dev pacts, workouts, trackers, logs, and Dev-owned photos only. Your main-app data will not be affected.")) return; const result = await GymPactSupabase.getClient().functions.invoke("reset-dev-data", { body: { sessionToken: token, dataEnvironment } }); if (result.error || result.data?.error) { window.alert(result.data?.error || "Couldn’t reset Dev test data."); return; } Object.assign(state, { pact: null, month: null, workouts: [], trackers: [] }); await loadPreview(); showTab("home"); }
async function loadPreview() { const supabase = GymPactSupabase.getClient(); const [pactResult, workoutResult, trackerResult, monthResult] = await Promise.all([supabase.functions.invoke("get-current-pact", { body: { sessionToken: token, dataEnvironment } }), supabase.functions.invoke("list-workouts", { body: { sessionToken: token, dataEnvironment } }), supabase.functions.invoke("get-exercise-progress", { body: { sessionToken: token, userId: athleteId, dataEnvironment } }), supabase.functions.invoke("monthly-pacts", { body: { action: "get", sessionToken: token, userId: athleteId, dataEnvironment } })]); state.pact = pactResult.data?.pact || null; state.weeklyCandidate = pactResult.data?.weeklyCandidate || null; state.renewalCandidate = pactResult.data?.renewalCandidate || null; state.recentCustomRequirements = pactResult.data?.recentCustomRequirements || []; state.workouts = Array.isArray(workoutResult.data?.workouts) ? workoutResult.data.workouts : []; state.trackers = (trackerResult.data?.trackers || []).filter(tracker => tracker.exerciseName !== "Steps"); state.month = monthResult.data?.pact || null; state.monthCandidate = monthResult.data || null; renderHome(); renderActivity(); renderProgress(); renderPacts(); }
loadPreview().catch(error => { console.error("Unable to load preview layout", error); document.querySelectorAll(".preview-screen").forEach(screen => { if (!screen.hidden) screen.insertAdjacentHTML("beforeend", '<p class="preview-reminder">Couldn’t load current data. Your original layout remains available.</p>'); }); });
const params = new URLSearchParams(location.search); showTab(["activity", "progress", "pacts"].includes(params.get("tab")) ? params.get("tab") : "home"); if (params.get("view") === "monthly") document.querySelector('[data-pact-view="monthly"]').click();

function openTrackerLog(index) {
  const tracker = state.trackers[index]; if (tracker) openLegacyTrackerLog(tracker);
}
function openLegacyTrackerLog(tracker) { const unit = trackerUnit(tracker); openDialog(`<form class="preview-modal" id="preview-tracker-log-form"><div class="preview-modal-head"><h3>${escapeHtml(trackerAction(tracker))}</h3><button type="button" data-close-dialog>Cancel</button></div><label>${escapeHtml(unit)}<input required name="amount" inputmode="numeric" min="1" step="1" type="number" autofocus></label><p class="preview-form-error" aria-live="polite"></p><div class="preview-modal-actions"><button type="button" data-close-dialog>Cancel</button><button class="preview-primary" type="submit">Save</button></div></form>`); $("#preview-tracker-log-form").addEventListener("submit", async event => { event.preventDefault(); const amount = Number(new FormData(event.currentTarget).get("amount")); const error = event.currentTarget.querySelector(".preview-form-error"); if (!Number.isInteger(amount) || amount <= 0) { error.textContent = `Enter a whole number of ${unit}.`; return; } const result = await GymPactSupabase.getClient().functions.invoke("log-exercise-set", { body: { sessionToken: token, userId: athleteId, exerciseName: tracker.exerciseName, reps: amount, dataEnvironment } }); if (result.error || result.data?.error) { error.textContent = result.data?.error || "Couldn’t save progress."; return; } closeActionDialog(); await loadPreview(); showTab("progress"); }); }

const renderProgressBase = renderProgress;
renderProgress = function () {
  renderProgressBase();
  const container = $("#preview-pact-progress"); const pact = state.pact;
  if (pact?.status !== "active" || !Array.isArray(pact.progress)) return;
  const participants = pact.progress;
  const selected = participants.find(person => person.userId === devProgressParticipantId) || participants.find(person => person.userId === athleteId) || participants[0];
  if (!selected) return;
  devProgressParticipantId = selected.userId;
  if (!selected.requirements?.some(requirement => (requirement.progressKey || requirement.type) === devProgressRequirementType)) devProgressRequirementType = selected.requirements?.[0]?.progressKey || selected.requirements?.[0]?.type || "workouts";
  const requirement = selected.requirements.find(item => (item.progressKey || item.type) === devProgressRequirementType);
  const own = selected.userId === athleteId;
  const days = addDevDays(pact.startDate, pact.endDate);
  container.innerHTML = "";
  const switcher = document.createElement("div"); switcher.className = "preview-progress-switch"; switcher.setAttribute("aria-label", "Participant");
  participants.forEach(person => { const button = document.createElement("button"); button.type = "button"; button.textContent = person.userId === athleteId ? "You" : person.displayName; button.classList.toggle("is-active", person.userId === selected.userId); button.setAttribute("aria-pressed", String(person.userId === selected.userId)); button.addEventListener("click", () => { devProgressParticipantId = person.userId; renderProgress(); }); switcher.append(button); });
  const strip = document.createElement("div"); strip.className = "preview-progress-day-strip"; strip.setAttribute("aria-label", requirement?.type === "steps" ? "Daily Steps" : "Workout days");
  if (requirement?.type === "steps") {
    const stepPerson = state.stepBreakdown?.people?.find(person => person.userId === selected.userId);
    if (!stepPerson) strip.textContent = "Loading daily steps…";
    else stepPerson.days.forEach(day => { const button = document.createElement("button"); const weekday = document.createElement("span"); const ring = document.createElement("span"); const value = document.createElement("b"); const amount = day.total === null ? 0 : Number(day.total); const total = day.total === null ? "—" : amount >= 1000 ? `${(amount / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k` : amount.toLocaleString(); button.type = "button"; button.className = "preview-progress-step-day"; button.disabled = Boolean(day.isFuture) || day.isEligible === false; if (day.isToday) button.classList.add("is-today"); weekday.textContent = new Date(`${day.localDate}T12:00:00`).toLocaleDateString(undefined, { weekday: "narrow" }); ring.style.setProperty("--step-fill", `${day.total === null || day.isFuture ? 0 : Math.min(100, day.suggestedSteps ? amount / day.suggestedSteps * 100 : 100)}%`); value.textContent = total; ring.appendChild(value); button.setAttribute("aria-label", `${day.localDate}: ${day.isEligible === false ? "before pact activation" : day.total === null ? "no entry" : `${amount.toLocaleString()} steps`}`); button.append(weekday, ring); if (!button.disabled) button.addEventListener("click", () => own ? openDevStepDay(day.localDate) : openDevPartnerStepReadOnly(selected.displayName, day)); strip.append(button); });
  } else days.forEach(date => { const logged = (pact.workoutDays?.[selected.userId] || []).filter(item => item.date === date); const future = date > gymPactDay(new Date()); const button = document.createElement("button"); button.type = "button"; button.className = "preview-progress-workout-day"; button.classList.toggle("is-complete", logged.length > 0); button.classList.toggle("is-today", date === gymPactDay(new Date())); button.disabled = future; button.textContent = `${new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: "narrow" })} ${new Date(`${date}T12:00:00`).getDate()}`; button.setAttribute("aria-label", `${date}: ${logged.length ? `${logged.length} qualifying workout${logged.length === 1 ? "" : "s"}` : "No qualifying workouts"}`); strip.append(button); });
  const selector = document.createElement("div"); selector.className = "preview-progress-requirements"; selector.setAttribute("role", "tablist"); selected.requirements.forEach(item => { const key = item.progressKey || item.type; const button = document.createElement("button"); button.type = "button"; button.textContent = requirementName(item); button.classList.toggle("is-active", key === devProgressRequirementType); button.setAttribute("role", "tab"); button.setAttribute("aria-selected", String(key === devProgressRequirementType)); button.addEventListener("click", () => { devProgressRequirementType = key; renderProgress(); }); selector.append(button); });
  const summary = document.createElement("p"); summary.className = "preview-progress-summary"; summary.textContent = `${requirementName(requirement)} · ${Number(requirement.completed || 0).toLocaleString()} / ${Number(requirement.targetAmount || 0).toLocaleString()}${requirement.unit ? ` ${requirement.unit}` : ""}`;
  container.append(switcher, strip, selector, summary);
  if (requirement?.type === "custom" && own) { const log = document.createElement("button"); log.type = "button"; log.className = "preview-inline-action"; log.textContent = `Log ${requirementName(requirement)}`; log.addEventListener("click", () => openDevCustomRequirement(requirement)); container.appendChild(log); }
};
function openDevStepDay(localDate) {
  const pact = state.pact; const today = gymPactDay(new Date()); const max = pact?.endDate && pact.endDate < today ? pact.endDate : today; const date = localDate || max;
  const weekStart = pact?.endDate ? addDevDays(pact.startDate, pact.endDate)[0] : pact?.startDate;
  const activeDay = pact?.activeAt ? gymPactDay(pact.activeAt) : "";
  const min = activeDay > (weekStart || "") ? activeDay : weekStart || "";
  openDialog(`<form class="preview-modal" id="preview-daily-steps-form"><div class="preview-modal-head"><h3>Update daily steps</h3><button type="button" data-close-dialog>Cancel</button></div><label>Date<input required name="date" min="${escapeHtml(min)}" max="${escapeHtml(max)}" value="${escapeHtml(date)}" type="date"></label><label>Total steps for this day<input required name="steps" inputmode="numeric" min="0" step="1" type="number"></label><p class="preview-form-error" aria-live="polite"></p><div class="preview-modal-actions"><button type="button" data-close-dialog>Cancel</button><button class="preview-primary" type="submit">Save daily total</button></div></form>`);
  const form = $("#preview-daily-steps-form"); const error = form.querySelector(".preview-form-error");
  const load = async () => { const result = await GymPactSupabase.getClient().functions.invoke("daily-steps", { body: { action: "get", sessionToken: token, userId: athleteId, localDate: form.elements.date.value, dataEnvironment } }); if (result.error || result.data?.error) { error.textContent = result.data?.error || "Couldn’t load this day."; return; } form.elements.steps.value = result.data.total ?? 0; error.textContent = ""; };
  form.elements.date.addEventListener("change", load); load();
  form.addEventListener("submit", async event => { event.preventDefault(); const steps = Number(form.elements.steps.value); if (!Number.isInteger(steps) || steps < 0) { error.textContent = "Enter a whole-number daily total of zero or more."; return; } const result = await GymPactSupabase.getClient().functions.invoke("daily-steps", { body: { action: "save", sessionToken: token, userId: athleteId, localDate: form.elements.date.value, steps, dataEnvironment, confirmReplaceLegacy: form.dataset.confirmLegacy === "true" } }); if (result.data?.requiresConfirmation) { form.dataset.confirmLegacy = "true"; error.textContent = `${result.data.error} Save again to confirm.`; return; } if (result.error || result.data?.error) { error.textContent = result.data?.error || "Couldn’t save daily steps."; return; } closeActionDialog(); await loadPreview(); showTab("progress"); });
}
function openDevCustomRequirement(requirement) {
  const pact = state.pact; if (!pact || !requirement?.id) return;
  const today = gymPactDay(new Date()); const max = pact.endDate < today ? pact.endDate : today;
  openDialog(`<section class="preview-modal"><div class="preview-modal-head"><h3>${escapeHtml(requirementName(requirement))}</h3><button type="button" data-close-dialog>Close</button></div><form id="preview-custom-requirement-form"><label>Date<input required name="date" min="${escapeHtml(pact.startDate)}" max="${escapeHtml(max)}" value="${escapeHtml(max)}" type="date"></label><label>Amount (${escapeHtml(requirement.unit || "")})<input required name="amount" inputmode="decimal" min="0.01" step="any" type="number"></label><p class="preview-form-error" aria-live="polite"></p><div class="preview-modal-actions"><button type="button" data-close-dialog>Cancel</button><button type="submit">Add amount</button><button type="submit" data-replace-custom>Replace day total</button></div></form><section class="preview-custom-history"><h4>Entries</h4><div>Loading…</div></section></section>`);
  const form = $("#preview-custom-requirement-form"); const error = form.querySelector(".preview-form-error"); const list = document.querySelector(".preview-custom-history > div");
  const call = async payload => { const result = await GymPactSupabase.getClient().functions.invoke("weekly-custom-entries", { body: { sessionToken: token, userId: athleteId, pactId: pact.id, requirementId: requirement.id, dataEnvironment, ...payload } }); if (result.error || result.data?.error) {
    const details = await result.error?.context?.json?.().catch(() => null);
    throw new Error(details?.error || result.data?.error || "Couldn’t update that custom goal.");
  } return result.data; };
  let entries = [];
  const renderEntries = items => { entries = items; list.innerHTML = entries.length ? entries.map(entry => `<p>${escapeHtml(entry.local_date)} · ${Number(entry.amount).toLocaleString()} ${escapeHtml(requirement.unit || "")}${entry.note ? ` — ${escapeHtml(entry.note)}` : ""} <button type="button" data-delete-custom="${escapeHtml(entry.id)}">Delete</button></p>`).join("") : "<p>No entries yet.</p>"; list.querySelectorAll("[data-delete-custom]").forEach(button => button.addEventListener("click", async () => { try { const data = await call({ action: "delete", entryId: button.dataset.deleteCustom }); renderEntries(data.entries || []); await loadPreview(); } catch (saveError) { error.textContent = saveError?.message || "Couldn’t delete entry."; } })); };
  call({ action: "list" }).then(data => renderEntries(data.entries || [])).catch(saveError => { list.textContent = "Couldn’t load entries."; error.textContent = saveError?.message || ""; });
  const save = async action => {
    const buttons = [...form.querySelectorAll('button[type="submit"]')];
    if (buttons.some(button => button.disabled)) return;
    const date = form.elements.date.value;
    if (action === "replace-day" && entries.some(entry => entry.local_date === date) &&
        !window.confirm("Replace all of your entries for this goal on the selected date?")) return;
    buttons.forEach(button => { button.disabled = true; });
    error.textContent = "";
    try {
      const data = await call({ action, localDate: date, amount: form.elements.amount.value });
      form.elements.amount.value = "";
      renderEntries(data.entries || []);
      try { await loadPreview(); } catch { error.textContent = "Entry saved, but pact progress couldn’t refresh yet."; }
    } catch (saveError) { error.textContent = saveError.message || "Couldn’t save entry."; }
    finally { buttons.forEach(button => { button.disabled = false; }); }
  };
  form.addEventListener("submit", event => { event.preventDefault(); save(event.submitter?.hasAttribute("data-replace-custom") ? "replace-day" : "add"); });
}
function openDevPartnerStepReadOnly(name, day) { openDialog(`<section class="preview-modal"><div class="preview-modal-head"><h3>${escapeHtml(name)}’s steps</h3><button type="button" data-close-dialog>Close</button></div><p>${escapeHtml(formatDate(day.localDate))}</p><p><strong>${day.total === null ? "No total recorded" : `${Number(day.total).toLocaleString()} steps`}</strong></p><p>Suggested pace: ${Number(day.suggestedSteps || 0).toLocaleString()} steps</p></section>`); }
const loadPreviewBase = loadPreview;
loadPreview = async function () { await loadPreviewBase(); if (!state.pact?.id) return; const result = await GymPactSupabase.getClient().functions.invoke("get-step-breakdown", { body: { sessionToken: token, pactId: state.pact.id, dataEnvironment } }); state.stepBreakdown = result.data?.people ? result.data : null; renderProgress(); };
