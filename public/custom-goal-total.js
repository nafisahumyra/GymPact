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
        if (goal?.trackingMethod === "daily") return dailyDefinition(goal) || "Once per completed day";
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

    function openTracking(goal, { request, refresh, selectedDate }) {
        if (document.querySelector(".custom-goal-total")) return;
        const daily = goal.trackingMethod === "daily";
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
        target.textContent = daily ? dailyDefinition(goal) : `Target: ${number(goal.targetAmount)} ${goal.unit} this week`;
        target.hidden = !target.textContent;
        q("[data-amount]").hidden = daily;
        amount.required = !daily;
        if (!daily && goal.unit) q("[data-amount]").firstChild.textContent = `Amount (${goal.unit})`;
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
            const completed = daily && entries.some(entry => entry.local_date === date);
            const progress = daily ? entries.length : entries.reduce((sum, entry) => sum + Number(entry.amount), 0);
            q("[data-progress]").textContent = `${number(progress)} / ${number(goal.targetAmount)} ${goal.unit || ""}`;
            q("[data-local-date]").textContent = new Date(`${date}T12:00:00Z`).toLocaleDateString(undefined, { timeZone: "UTC", month: "short", day: "numeric" });
            status.textContent = completed ? "Completed" : !allowed ? "This date isn’t available for logging." : "";
            form.hidden = !(allowed || editId);
            submit.textContent = daily ? completed ? "Undo" : "Mark complete" : editId ? "Save correction" : "Add progress";
            cancelEdit.hidden = !editId;
            list.replaceChildren();
            if (!daily && entries.length) {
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
            if (daily) {
                const completed = state.entries.some(entry => entry.local_date === date);
                update({ date, action: completed ? "undo" : "mark" });
            } else {
                const value = amount.valueAsNumber;
                if (!Number.isFinite(value) || value <= 0) { error.textContent = "Enter an amount greater than zero."; return; }
                update(editId ? { action: "update-progress", entryId: editId, amount: value } : { action: "add-progress", date, amount: value });
            }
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
