(function () {
    const names = { workouts: "Workouts", steps: "Steps", pushups: "Pushups", pullups: "Pullups", hiit: "HIIT sessions" };
    const units = { workouts: "sessions", steps: "steps", pushups: "reps", pullups: "reps", hiit: "sessions" };
    const formatNumber = new Intl.NumberFormat(undefined, { maximumFractionDigits: 20 });
    const formatRange = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
    const formatDay = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
    const initialsFor = name => name.trim().charAt(0).toUpperCase();

    function create(pact, athleteId, { onAccept, onDecline }) {
        const members = pact.participantDetails || [];
        const sender = members.find(member => member.userId === pact.createdBy)?.displayName || "Your partner";
        const recipient = members.find(member => member.userId === athleteId)?.displayName || "You";
        const card = document.createElement("article");
        card.className = "gp-weekly-request";
        card.setAttribute("aria-label", "Weekly pact invitation");
        card.innerHTML = `<div class="avatars" aria-hidden="true"><span class="avatar"></span><span class="avatar"></span></div>
            <h2>Weekly pact</h2><p class="dates"></p><p class="status">Awaiting your signature</p>
            <div class="commitment"><p class="label">THE COMMITMENT</p><div class="metrics"></div>
                <div class="wager"><p class="label"></p><p></p></div></div>
            <form novalidate><div class="signatures">
                <div class="signature"><div class="signer"></div><div class="signed-initials"></div><div class="sign-state"></div></div>
                <div class="signature pending"><label><span class="signer">Your signature</span><input type="text" placeholder="Enter initials" aria-label="Your initials" maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false" required data-pending-pact-initials></label><div class="sign-state">Pending</div></div>
            </div><button class="accept" type="submit">Sign &amp; accept</button></form>
            <button class="decline" type="button">Decline</button><p class="feedback" data-pending-pact-signature-error aria-live="polite"></p>`;
        const q = selector => card.querySelector(selector);
        const set = (selector, value) => { q(selector).textContent = value; };
        set(".avatar:first-child", initialsFor(sender));
        set(".avatar:last-child", initialsFor(recipient));
        const start = new Date(pact.startDate + "T12:00:00Z"), end = new Date(pact.endDate + "T12:00:00Z");
        set(".dates", `${(start.getUTCFullYear() === end.getUTCFullYear() ? formatDay : formatRange).format(start)} – ${formatRange.format(end)}`);
        set(".signature:not(.pending) .signer", sender);
        set(".signed-initials", pact.creatorInitials || "—");
        set(".signature:not(.pending) .sign-state", pact.creatorInitials ? "✓ Signed" : "Signature unavailable");
        set(".wager .label", pact.wagerType === "reward" ? "REWARD" : "PUNISHMENT");
        set(".wager p:last-child", pact.wagerDescription || "—");

        const metricGrid = q(".metrics");
        const requirements = pact.requirements || [];
        metricGrid.dataset.columns = String(Math.min(3, requirements.length));
        for (const requirement of requirements) {
            const metric = document.createElement("div");
            const targetFor = userId => {
                const own = pact.progress?.find(person => person.userId === userId)?.requirements;
                return own?.find(item => (item.progressKey || item.type) === (requirement.progressKey || requirement.type))?.targetAmount ?? requirement.targetAmount;
            };
            const from = targetFor(pact.createdBy), to = targetFor(athleteId);
            const add = (className, value) => { const row = document.createElement("div"); row.className = className; row.textContent = value; metric.appendChild(row); };
            const value = number => Number.isFinite(Number(number)) && number != null ? formatNumber.format(number) : "—";
            if (Number(from) !== Number(to) && from !== to) {
                add("metric-name", sender);
                add("value", value(from));
                add("metric-name", "You");
                add("value", value(to));
            } else add("value", value(to));
            add("metric-name", requirement.type === "custom" ? requirement.customName || "Custom goal" : names[requirement.type] || requirement.type);
            const presentation = window.GymPactCustomGoalTotal.pendingRequirementPresentation(requirement);
            const unit = requirement.type === "custom" ? presentation.unit : units[requirement.type] || requirement.unit;
            add("per", unit ? `${unit}/week` : "/ week");
            const { definition } = presentation;
            if (definition) add("per", definition);
            metricGrid.appendChild(metric);
        }
        const input = q("input");
        input.addEventListener("input", () => { input.value = input.value.toUpperCase(); });
        q("form").addEventListener("submit", event => {
            event.preventDefault();
            if (!q(".accept").disabled) onAccept(card);
        });
        q(".decline").addEventListener("click", () => {
            if (window.confirm("Decline this weekly pact?")) onDecline(card);
        });
        return card;
    }
    window.GymPactWeeklyRequest = { create };
})();
