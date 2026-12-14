(function () {
    const format = value => Number(value).toLocaleString();
    const dayDate = date => new Date(`${date}T12:00:00Z`);
    const dayLabel = (date, options) => dayDate(date).toLocaleDateString(undefined, { ...options, timeZone: "UTC" });
    const eligible = day => Boolean(day && !day.isFuture && day.isEligible !== false);

    function renderStrip(person, { label = "Daily Steps", selectedDate, onDay, locked = false } = {}) {
        const strip = document.createElement("div");
        strip.className = "pact-steps-strip is-week-strip";
        strip.setAttribute("role", "group");
        strip.setAttribute("aria-label", label);
        if (!person) {
            strip.setAttribute("aria-busy", "true");
            strip.textContent = "Loading daily steps…";
            return strip;
        }
        strip.style.setProperty("--step-day-count", Math.max(1, person.days.length));
        for (const day of person.days) {
            const button = document.createElement("button"), weekday = document.createElement("span");
            const ring = document.createElement("span"), amountInside = document.createElement("b");
            const amount = day.total === null ? 0 : Number(day.total);
            const total = day.total === null ? "—" : amount >= 1000
                ? `${(amount / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k` : format(amount);
            button.type = "button";
            button.className = "pact-steps-day";
            button.classList.toggle("is-unavailable", !eligible(day));
            button.dataset.stepDate = day.localDate;
            button.disabled = locked || !eligible(day) || !onDay;
            if (day.isToday) button.setAttribute("aria-current", "date");
            if (selectedDate != null) button.setAttribute("aria-pressed", String(selectedDate === day.localDate));
            button.setAttribute("aria-label", `${day.localDate}: ${day.isEligible === false ? "before pact activation" : day.total === null ? "no entry" : `${format(amount)} steps`}${day.isToday ? ", today" : ""}`);
            weekday.textContent = dayLabel(day.localDate, { weekday: "narrow" });
            ring.className = "pact-steps-ring";
            ring.style.setProperty("--step-fill", `${day.total === null || day.isFuture ? 0 : Math.min(100, day.suggestedSteps ? amount / day.suggestedSteps * 100 : 100)}%`);
            amountInside.textContent = total;
            ring.append(amountInside);
            button.append(weekday, ring);
            if (!button.disabled) button.addEventListener("click", () => onDay(day));
            strip.append(button);
        }
        return strip;
    }

    async function invoke(client, endpoint, body) {
        const { data, error } = await client.functions.invoke(endpoint, { body });
        const details = error ? await error.context?.json?.().catch(() => null) : data;
        if (details?.requiresConfirmation) return details;
        if (error || !data || data.error) throw new Error(details?.error || "Please try again.");
        return data;
    }
    const load = (client, { sessionToken, pactId, dataEnvironment }) =>
        invoke(client, "get-step-breakdown", { sessionToken, pactId, dataEnvironment });

    function openLogger({ client, identity, endDate, today, selectedDate, refresh, onBreakdown }) {
        if (document.querySelector(".steps-log")) return;
        const dialog = document.createElement("dialog");
        dialog.className = "steps-log";
        dialog.setAttribute("aria-labelledby", "steps-log-title");
        dialog.innerHTML = `<header><h2 id="steps-log-title">Steps</h2><button type="button" class="steps-log-close" aria-label="Close">×</button></header>
            <p class="steps-log-summary" role="status">Loading weekly steps…</p>
            <div class="steps-log-progress" role="progressbar" aria-label="Weekly steps" aria-valuemin="0" hidden><div></div></div>
            <div class="steps-log-strip"></div>
            <form hidden novalidate>
                <p class="steps-log-date"></p>
                <input class="steps-log-total" type="text" inputmode="numeric" placeholder="0" id="steps-log-total" required>
                <label for="steps-log-total">Total steps for this day</label>
                <button type="submit" class="steps-log-save">Save daily total</button>
            </form><p class="steps-log-feedback" role="status"></p>`;
        const q = selector => dialog.querySelector(selector);
        const close = q(".steps-log-close"), input = q("input"), form = q("form"), save = q(".steps-log-save");
        const feedback = q(".steps-log-feedback"), progress = q(".steps-log-progress");
        let current = null, selected = selectedDate, busy = false, confirmation = null, legacyCheck = false;
        const viewport = window.visualViewport;
        function fitViewport() {
            dialog.style.setProperty("--steps-log-height", `${viewport.height}px`);
            dialog.style.setProperty("--steps-log-center-offset", `${viewport.offsetTop + (viewport.height - window.innerHeight) / 2}px`);
            if (document.activeElement === input && input.getBoundingClientRect().bottom > dialog.getBoundingClientRect().bottom - 12) {
                input.scrollIntoView({ block: "nearest" });
            }
        }
        const isOpen = () => today() <= endDate;
        const selectedDay = () => current?.days.find(day => day.localDate === selected);
        const paintStrip = (focusDate) => {
            const strip = renderStrip(current, { label: "Select a day for your steps", selectedDate: selected, onDay: select, locked: busy });
            q(".steps-log-strip").replaceChildren(strip);
            if (focusDate) [...strip.children].find(button => button.dataset.stepDate === focusDate)?.focus({ preventScroll: true });
        };
        function select(day) {
            if (busy || !eligible(day) || selected === day.localDate) return;
            selected = day.localDate;
            feedback.textContent = "";
            fillDate();
            paintStrip(selected);
        }
        function fillDate() {
            const day = selectedDay();
            form.hidden = !eligible(day);
            confirmation = null;
            legacyCheck = day?.source === "legacy";
            if (!day) return;
            q(".steps-log-date").textContent = dayLabel(day.localDate, { weekday: "long", month: "long", day: "numeric" }) + (day.isToday ? " · Today" : "");
            input.value = day.total === null ? "" : format(day.total);
        }
        async function read() {
            const breakdown = await load(client, identity);
            if (breakdown.pactId !== identity.pactId || breakdown.status !== "active" || !isOpen()) throw new Error("This Steps goal is no longer open for updates.");
            const person = breakdown.people?.find(item => item.userId === identity.userId);
            if (!person) throw new Error("Your daily Steps aren’t available.");
            current = person;
            if (!eligible(selectedDay())) selected = person.days.find(day => day.isToday && eligible(day))?.localDate
                ?? person.days.filter(eligible).at(-1)?.localDate;
            const total = Number(person.total), target = Number(person.target) || 0;
            q(".steps-log-summary").textContent = `${format(total)} of ${format(target)} this week`;
            progress.hidden = false;
            progress.setAttribute("aria-valuemax", String(target));
            progress.setAttribute("aria-valuenow", String(Math.min(total, target)));
            progress.setAttribute("aria-valuetext", `${format(total)} of ${format(target)} steps`);
            progress.firstElementChild.style.width = `${target ? Math.min(100, total / target * 100) : 0}%`;
            fillDate();
            onBreakdown?.(breakdown);
        }
        function unavailable(error) {
            current = null;
            q(".steps-log-summary").textContent = "Weekly steps unavailable";
            q(".steps-log-strip").replaceChildren();
            progress.hidden = form.hidden = true;
            feedback.textContent = error.message;
        }
        input.addEventListener("focus", () => { input.value = input.value.replaceAll(",", ""); });
        const readAmount = () => {
            const raw = input.value.replaceAll(",", "").trim();
            return /^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) ? Number(raw) : null;
        };
        input.addEventListener("blur", () => { const amount = readAmount(); if (amount !== null) input.value = format(amount); });
        input.addEventListener("input", () => { confirmation = null; feedback.textContent = ""; });
        form.addEventListener("submit", async event => {
            event.preventDefault();
            if (busy || !eligible(selectedDay())) return;
            if (!isOpen()) { unavailable(new Error("This Steps goal is no longer open for updates.")); return; }
            const steps = readAmount();
            if (steps === null) { feedback.textContent = "Enter a whole number of steps, including zero."; return; }
            const confirmKey = `${selected}:${steps}`;
            if (legacyCheck && confirmation !== confirmKey) {
                confirmation = confirmKey;
                feedback.textContent = "This will replace the workout steps recorded for this day. Save again to confirm.";
                return;
            }
            busy = close.disabled = input.disabled = save.disabled = true;
            feedback.textContent = "";
            paintStrip();
            try {
                const result = await invoke(client, "daily-steps", {
                    ...identity, action: "save", localDate: selected, steps, confirmReplaceLegacy: confirmation === confirmKey
                });
                if (result.requiresConfirmation) {
                    legacyCheck = true;
                    confirmation = confirmKey;
                    feedback.textContent = `${result.error || "This will replace the existing steps."} Save again to confirm.`;
                    return;
                }
                confirmation = null;
                const [reloaded, refreshed] = await Promise.allSettled([read(), Promise.resolve().then(() => refresh(result))]);
                if (reloaded.status === "rejected") {
                    unavailable(new Error("Daily total saved. Reopen this dialog to see the latest steps."));
                } else feedback.textContent = refreshed.status === "rejected"
                    ? "Daily total saved. Refresh GymPact to update your other views." : "Daily total saved.";
            } catch (error) {
                feedback.textContent = error.message || "Couldn’t save daily steps.";
            } finally {
                busy = close.disabled = input.disabled = save.disabled = false;
                if (current) paintStrip();
            }
        });
        close.addEventListener("click", () => dialog.close());
        dialog.addEventListener("cancel", event => { if (busy) event.preventDefault(); });
        dialog.addEventListener("close", () => {
            window.removeEventListener("resize", fitViewport);
            viewport?.removeEventListener("resize", fitViewport);
            viewport?.removeEventListener("scroll", fitViewport);
            dialog.remove();
        }, { once: true });
        document.body.append(dialog);
        dialog.showModal();
        if (viewport) {
            fitViewport();
            window.addEventListener("resize", fitViewport);
            viewport.addEventListener("resize", fitViewport);
            viewport.addEventListener("scroll", fitViewport);
        }
        read().then(() => { if (dialog.open) paintStrip(); }).catch(error => { if (dialog.open) unavailable(error); });
    }

    window.GymPactStepsWeek = { renderStrip, load, openLogger };
})();
