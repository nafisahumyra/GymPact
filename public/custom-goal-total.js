(function () {
    const number = value => Number(value).toLocaleString(undefined, { maximumFractionDigits: 8 });
    function localDate(value = new Date()) {
        const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(value));
        const keys = Object.fromEntries(parts.map(part => [part.type, part.value]));
        return `${keys.year}-${keys.month}-${keys.day}`;
    }
    function eligibleDays(start, end, today = localDate()) {
        if (!start || !end) return [];
        const dates = [];
        const cursor = new Date(`${end}T12:00:00Z`);
        for (let index = 0; index < 7 && Number.isFinite(cursor.getTime()); index += 1) {
            const date = cursor.toISOString().slice(0, 10);
            if (date < start || date < today) break;
            dates.unshift(date);
            cursor.setUTCDate(cursor.getUTCDate() - 1);
        }
        return dates;
    }
    function dailyEstimate(amount, start, end, firstEligibleDate) {
        const duration = eligibleDays(start, end, firstEligibleDate).length;
        const total = Number(amount);
        return duration && Number.isFinite(total) && total > 0 ? number(Number((total / duration).toFixed(1))) : null;
    }
    function cumulativeTodayLabel(goal, pact) {
        if (goal.trackingMethod !== "weekly" || goal.showDailyPace !== true) return null;
        const name = goal.customName?.trim();
        const unit = goal.unit?.trim();
        if (!name || !unit) return null;
        // Use the pact's full eligible window, not the days remaining as Today rolls over.
        const firstEligible = pact.activeAt ? localDate(pact.activeAt) : pact.startDate;
        const estimate = dailyEstimate(goal.targetAmount, pact.startDate, pact.endDate, firstEligible);
        const sentenceName = name === name.charAt(0) + name.slice(1).toLocaleLowerCase() && name !== name.toLocaleUpperCase() ? name.toLocaleLowerCase() : name;
        return estimate === null ? null : `Aim for ≈ ${estimate} ${unit} of ${sentenceName}`;
    }
    function dailyDefinition(goal) {
        return goal?.trackingMethod === "daily" && Number(goal.dailyAmount) > 0 && goal.dailyUnit?.trim()
            ? `${number(goal.dailyAmount)} ${goal.dailyUnit} / day` : "";
    }
    function description(goal) {
        if (goal?.trackingMethod === "daily") return dailyDefinition(goal);
        if (goal?.trackingMethod === "weekly") return "Throughout the week";
        return "";
    }
    function pendingRequirementPresentation(requirement) {
        const daily = requirement.type === "custom" && requirement.trackingMethod === "daily";
        return {
            definition: daily ? dailyDefinition(requirement) : description(requirement),
            unit: daily ? "" : requirement.unit,
        };
    }
    function dayStrip(goal, { onDay } = {}) {
        const strip = document.createElement("div");
        strip.className = "custom-goal-days";
        strip.setAttribute("aria-label", `${goal.customName || "Daily goal"} completion days`);
        const today = localDate();
        for (const day of goal.customDays || []) {
            const date = new Date(`${day.date}T12:00:00Z`);
            const label = date.toLocaleDateString(undefined, { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
            const actionable = day.eligible && day.date <= today && onDay;
            const item = document.createElement(actionable ? "button" : "span");
            item.className = "custom-goal-day";
            item.classList.toggle("is-complete", day.completed);
            item.classList.toggle("is-unavailable", !day.eligible || day.date > today);
            if (day.date === today) item.setAttribute("aria-current", "date");
            item.setAttribute("aria-label", `${label}: ${day.completed ? "completed" : !day.eligible || day.date > today ? "unavailable" : "not completed"}`);
            const weekday = document.createElement("span");
            weekday.textContent = date.toLocaleDateString(undefined, { timeZone: "UTC", weekday: "narrow" });
            const mark = document.createElement("b");
            mark.textContent = day.completed ? "✓" : date.getUTCDate();
            item.append(weekday, mark);
            if (actionable) { item.type = "button"; item.addEventListener("click", () => onDay(day.date)); }
            else item.setAttribute("role", "img");
            strip.appendChild(item);
        }
        return strip;
    }
    function open(requirement, { save, refresh }) {
        if (document.querySelector(".custom-goal-total")) return;
        const dialog = document.createElement("dialog");
        dialog.className = "custom-goal-total";
        dialog.setAttribute("aria-labelledby", "custom-goal-total-title");
        dialog.innerHTML = `<form>
            <h2 id="custom-goal-total-title"></h2>
            <p data-target></p>
            <label>Current total<input name="total" type="number" min="0" step="any" inputmode="decimal" required autofocus></label>
            <p role="alert" data-error></p>
            <div><button type="button" data-cancel>Cancel</button><button type="submit">Save progress</button></div>
        </form>`;
        const form = dialog.querySelector("form");
        const total = form.elements.total;
        const button = form.querySelector('[type="submit"]');
        const cancel = form.querySelector("[data-cancel]");
        const error = form.querySelector("[data-error]");
        const title = requirement.customName || "Custom goal";
        const progress = Number(requirement.rawCompleted ?? requirement.completed ?? 0);
        const target = Number(requirement.targetAmount);
        dialog.querySelector("h2").textContent = title;
        dialog.querySelector("[data-target]").textContent = `${progress.toLocaleString()} / ${target.toLocaleString()}${requirement.unit ? ` ${requirement.unit}` : ""}`;
        total.value = String(progress);
        cancel.addEventListener("click", () => dialog.close());
        dialog.addEventListener("cancel", event => { if (button.disabled) event.preventDefault(); });
        dialog.addEventListener("close", () => dialog.remove(), { once: true });
        form.addEventListener("submit", async event => {
            event.preventDefault();
            if (button.disabled) return;
            const value = total.valueAsNumber;
            if (!Number.isFinite(value) || value < 0) { error.textContent = "Enter a total of zero or more."; return; }
            error.textContent = "";
            button.disabled = cancel.disabled = true;
            try {
                await save(value);
            } catch (failure) {
                error.textContent = failure.message || "Couldn’t save your goal progress.";
                button.disabled = cancel.disabled = false;
                return;
            }
            try {
                await refresh();
                dialog.close();
            } catch {
                error.textContent = "Progress saved. Refresh GymPact to see the new total.";
                cancel.disabled = false;
                cancel.textContent = "Close";
            }
        });
        document.body.appendChild(dialog);
        dialog.showModal();
    }

    function openDailyTracking(goal, { request, refresh, selectedDate, pact }) {
        const dialog = document.createElement("dialog");
        dialog.className = "custom-goal-total gp-daylog";
        dialog.setAttribute("aria-labelledby", "custom-tracking-title");
        dialog.innerHTML = `<div class="daylog-handle" aria-hidden="true"></div>
            <header class="daylog-top"><h2 id="custom-tracking-title"></h2>
                <button class="daylog-close" type="button" aria-label="Close">×</button></header>
            <p class="daylog-range"></p><p class="daylog-definition" hidden></p>
            <div class="daylog-content" hidden>
                <div class="daylog-progress" aria-live="polite"><span class="daylog-total"></span><span class="daylog-of"></span></div>
                <div class="daylog-track" role="progressbar" aria-label="Completed days" aria-valuemin="0"><div></div></div>
                <div class="daylog-week" role="group" aria-label="Select a day"></div>
                <div class="daylog-detail"><button class="daylog-action" type="button"></button></div>
            </div><p data-status role="status">Loading progress…</p><p data-error role="alert"></p>`;
        const q = selector => dialog.querySelector(selector);
        const close = q(".daylog-close"), content = q(".daylog-content"), strip = q(".daylog-week");
        const action = q(".daylog-action"), detail = q(".daylog-detail"), track = q(".daylog-track");
        const error = q("[data-error]"), status = q("[data-status]");
        const target = Number(goal.targetAmount);
        const asDate = day => new Date(`${day}T12:00:00Z`);
        const shortDate = day => asDate(day).toLocaleDateString(undefined, { timeZone: "UTC", month: "short", day: "numeric" });
        let state, selected = selectedDate, busy = false;
        q("h2").textContent = goal.customName || "Custom goal";
        q(".daylog-range").textContent = `${shortDate(pact.startDate)} – ${shortDate(pact.endDate)}`;
        const definition = q(".daylog-definition");
        definition.textContent = dailyDefinition(goal);
        definition.hidden = !definition.textContent;
        const isOpen = () => localDate() <= pact.endDate;
        const canSelect = day => Boolean(state?.eligibleDates.includes(day) && day <= state.today);
        const completed = day => state.entries.some(entry => entry.local_date === day);

        function render(focusDate) {
            const saved = new Set(state.entries.map(entry => entry.local_date));
            if (!canSelect(selected)) selected = canSelect(state.today)
                ? state.today : state.eligibleDates.filter(canSelect).at(-1);
            q(".daylog-total").textContent = number(saved.size);
            q(".daylog-of").textContent = `/ ${number(target)} days completed`;
            track.setAttribute("aria-valuemax", String(target));
            track.setAttribute("aria-valuenow", String(Math.min(saved.size, target)));
            track.setAttribute("aria-valuetext", `${saved.size} of ${target} days completed`);
            track.firstElementChild.style.width = `${Math.min(100, saved.size / target * 100)}%`;
            strip.style.setProperty("--day-count", Math.max(1, state.eligibleDates.length));
            strip.replaceChildren();
            for (const date of state.eligibleDates) {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "daylog-day";
                button.disabled = !canSelect(date);
                const done = saved.has(date), today = date === state.today;
                button.setAttribute("aria-pressed", String(date === selected));
                button.setAttribute("aria-label", `${shortDate(date)}${today ? ", today" : ""}${done ? ", completed" : ""}`);
                if (today) button.setAttribute("aria-current", "date");
                const weekday = document.createElement("span"), circle = document.createElement("span"), todayLabel = document.createElement("span");
                weekday.className = "daylog-weekday";
                weekday.textContent = asDate(date).toLocaleDateString(undefined, { timeZone: "UTC", weekday: "narrow" });
                circle.className = "daylog-circle";
                if (done) {
                    button.classList.add("is-done");
                    circle.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>';
                } else circle.textContent = asDate(date).getUTCDate();
                todayLabel.className = "daylog-today";
                if (today) todayLabel.textContent = "Today";
                button.append(weekday, circle, todayLabel);
                button.addEventListener("click", () => {
                    if (busy || !canSelect(date)) return;
                    selected = date;
                    render(date);
                });
                strip.append(button);
                if (focusDate === date) button.focus({ preventScroll: true });
            }
            const done = selected && completed(selected);
            action.textContent = done ? "Undo" : "Mark complete";
            action.classList.toggle("is-undo", Boolean(done));
            detail.hidden = !selected || !isOpen();
            content.hidden = false;
        }

        async function update(payload) {
            if (busy) return;
            busy = true;
            action.disabled = close.disabled = true;
            content.setAttribute("aria-busy", "true");
            error.textContent = "";
            try {
                state = await request(payload);
                render();
                if (payload.action !== "list") {
                    try { await refresh(); }
                    catch { error.textContent = "Progress saved. Refresh GymPact to see the latest total."; }
                }
            } catch (failure) {
                error.textContent = failure.message || "Couldn’t update progress.";
                if (payload.action !== "list") {
                    // A write may have succeeded even if its response was interrupted.
                    try { state = await request({ action: "list" }); render(); }
                    catch { state = null; content.hidden = true; }
                    if (state) await Promise.resolve().then(refresh).catch(() => {});
                }
                return;
            } finally {
                busy = false;
                action.disabled = close.disabled = false;
                content.removeAttribute("aria-busy");
                status.textContent = "";
            }
        }
        action.addEventListener("click", () => {
            if (busy || !canSelect(selected)) return;
            if (!isOpen()) { detail.hidden = true; return; }
            update({ action: completed(selected) ? "undo" : "mark", date: selected });
        });
        close.addEventListener("click", () => dialog.close());
        dialog.addEventListener("cancel", event => { if (busy) event.preventDefault(); });
        dialog.addEventListener("close", () => dialog.remove(), { once: true });
        document.body.appendChild(dialog);
        dialog.showModal();
        update({ action: "list" });
    }

    function openTracking(goal, { request, refresh, selectedDate, pact }) {
        if (document.querySelector(".custom-goal-total")) return;
        if (goal.trackingMethod === "daily") return openDailyTracking(goal, { request, refresh, selectedDate, pact });
        const dialog = document.createElement("dialog");
        dialog.className = "custom-goal-total";
        dialog.setAttribute("aria-labelledby", "custom-tracking-title");
        dialog.innerHTML = `<h2 id="custom-tracking-title"></h2><p data-target></p><p data-progress></p>
            <p data-local-date></p><form hidden>
            <label data-amount>Amount<input name="amount" type="number" step="any" inputmode="decimal" required></label>
            <div><button type="button" data-cancel-edit hidden>Cancel edit</button><button type="submit"></button></div>
            </form><p role="status" data-status>Loading progress…</p><p role="alert" data-error></p>
            <div data-entries></div><button type="button" data-close>Close</button>`;
        const q = selector => dialog.querySelector(selector);
        const form = q("form"), amount = form.elements.amount, submit = q('[type="submit"]');
        const status = q("[data-status]"), error = q("[data-error]"), list = q("[data-entries]");
        const cancelEdit = q("[data-cancel-edit]");
        let state, date, editId = null, busy = false;
        q("h2").textContent = goal.customName || "Custom goal";
        const target = q("[data-target]");
        target.textContent = `Target: ${number(goal.targetAmount)} ${goal.unit} this week`;
        if (goal.unit) q("[data-amount]").firstChild.textContent = `Amount (${goal.unit})`;
        const setBusy = value => {
            busy = value;
            dialog.querySelectorAll("button,input").forEach(control => { control.disabled = value; });
        };
        const update = async payload => {
            if (busy) return;
            setBusy(true);
            error.textContent = "";
            try {
                state = await request(payload);
            } catch (failure) {
                error.textContent = failure.message || "Couldn’t update progress.";
                setBusy(false);
                return;
            }
            setBusy(false);
            date = selectedDate || state.today;
            editId = null;
            amount.value = "";
            render();
            if (payload.action !== "list") {
                try { await refresh(); }
                catch { error.textContent = "Progress saved. Refresh GymPact to see the latest total."; }
            }
        };
        const render = () => {
            const entries = state.entries || [];
            const allowed = date <= state.today && state.eligibleDates.includes(date);
            const progress = entries.reduce((sum, entry) => sum + Number(entry.amount), 0);
            q("[data-progress]").textContent = `${number(progress)} / ${number(goal.targetAmount)} ${goal.unit || ""}`;
            q("[data-local-date]").textContent = new Date(`${date}T12:00:00Z`).toLocaleDateString(undefined, { timeZone: "UTC", month: "short", day: "numeric" });
            status.textContent = !allowed ? "This date isn’t available for logging." : "";
            form.hidden = !(allowed || editId);
            submit.textContent = editId ? "Save correction" : "Add progress";
            cancelEdit.hidden = !editId;
            list.replaceChildren();
            if (entries.length) {
                const heading = document.createElement("h3");
                heading.textContent = "Progress entries";
                list.appendChild(heading);
                for (const entry of entries) {
                    const row = document.createElement("div");
                    row.className = "custom-goal-entry";
                    const value = document.createElement("span");
                    value.textContent = `${entry.local_date} · ${number(entry.amount)} ${goal.unit || ""}`;
                    const edit = document.createElement("button"), remove = document.createElement("button");
                    edit.type = remove.type = "button";
                    edit.textContent = "Edit";
                    remove.textContent = "Delete";
                    edit.addEventListener("click", () => { editId = entry.id; amount.value = String(entry.amount); render(); amount.focus(); });
                    remove.addEventListener("click", () => {
                        if (window.confirm("Delete this progress entry?")) update({ action: "delete-progress", entryId: entry.id });
                    });
                    row.append(value, edit, remove);
                    list.appendChild(row);
                }
            }
        };
        cancelEdit.addEventListener("click", () => { editId = null; amount.value = ""; render(); });
        form.addEventListener("submit", event => {
            event.preventDefault();
            const value = amount.valueAsNumber;
            if (!Number.isFinite(value) || value <= 0) { error.textContent = "Enter an amount greater than zero."; return; }
            update(editId ? { action: "update-progress", entryId: editId, amount: value } : { action: "add-progress", date, amount: value });
        });
        q("[data-close]").addEventListener("click", () => dialog.close());
        dialog.addEventListener("cancel", event => { if (busy) event.preventDefault(); });
        dialog.addEventListener("close", () => dialog.remove(), { once: true });
        document.body.appendChild(dialog);
        dialog.showModal();
        update({ action: "list" });
    }

    async function request(client, params) {
        const { data, error } = await client.functions.invoke("weekly-custom-entries", { body: params });
        if (error || data?.error) {
            const details = await error?.context?.json?.().catch(() => null);
            throw new Error(details?.error || data?.error || "Couldn’t save your goal progress. Please try again.");
        }
        return data;
    }

    const save = (client, params) => request(client, { ...params, action: "set-total" });
    window.GymPactCustomGoalTotal = { open, openTracking, request, save, dayStrip, description, dailyDefinition, pendingRequirementPresentation, eligibleDays, dailyEstimate, cumulativeTodayLabel, localDate };
})();
