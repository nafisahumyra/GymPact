(function () {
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

    async function save(client, params) {
        const { data, error } = await client.functions.invoke("weekly-custom-entries", { body: { action: "set-total", ...params } });
        if (error || data?.error) {
            const details = await error?.context?.json?.().catch(() => null);
            throw new Error(details?.error || data?.error || "Couldn’t save your goal progress. Please try again.");
        }
    }

    window.GymPactCustomGoalTotal = { open, save };
})();
