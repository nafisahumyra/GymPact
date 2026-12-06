(function () {
    let closeCurrent = null;
    const close = () => closeCurrent?.();

    function open(pact, date, anchor, { viewerId, today, formatDate, onAdd }) {
        close();
        const entries = (pact.checkins || []).filter(entry => entry.date === date);
        const canAdd = pact.status === "active" && date >= pact.monthStart && date <= pact.monthEnd && date <= today;
        if (!entries.length && !canAdd) return;
        const popup = document.createElement("aside");
        popup.className = "monthly-checkin-popover";
        popup.classList.toggle("has-entries", entries.length > 0);
        popup.setAttribute("role", "dialog");
        popup.setAttribute("aria-label", `Check-ins for ${formatDate(date)}`);
        popup.tabIndex = -1;
        anchor.setAttribute("aria-expanded", "true");

        for (const entry of entries) {
            const row = document.createElement("div");
            row.className = "monthly-checkin-popover-entry";
            const author = document.createElement("span");
            author.textContent = entry.displayName || "Pact participant";
            const body = document.createElement("p");
            body.textContent = entry.body;
            row.append(author, body);
            if (entry.note) {
                const note = document.createElement("p");
                note.className = "monthly-checkin-popover-note";
                note.textContent = entry.note;
                row.appendChild(note);
            }
            popup.appendChild(row);
        }
        let add;
        if (canAdd) {
            add = document.createElement("button");
            add.type = "button";
            add.className = "monthly-checkin-popover-action";
            add.textContent = entries.some(entry => entry.userId === viewerId) ? "+ Add another check-in" : "+ Add check-in";
            add.addEventListener("click", () => { close(); onAdd(date, pact.id); });
            popup.appendChild(add);
        }
        document.body.appendChild(popup);
        const viewport = window.visualViewport;
        const position = () => {
            const rect = anchor.getBoundingClientRect();
            const x = viewport?.offsetLeft ?? 0, y = viewport?.offsetTop ?? 0;
            const width = viewport?.width ?? window.innerWidth, height = viewport?.height ?? window.innerHeight;
            const inset = 8, gap = 6;
            if (!anchor.isConnected || !anchor.getClientRects().length || rect.bottom < y || rect.top > y + height) return close();
            popup.style.maxWidth = `${Math.max(0, width - inset * 2)}px`;
            const below = Math.max(0, y + height - inset - rect.bottom - gap);
            const above = Math.max(0, rect.top - gap - y - inset);
            const flip = popup.scrollHeight + 2 > below && above > below;
            popup.style.maxHeight = `${flip ? above : below}px`;
            const box = popup.getBoundingClientRect();
            popup.style.left = `${Math.max(x + inset, Math.min(rect.left, x + width - inset - box.width))}px`;
            popup.style.top = `${flip ? rect.top - gap - box.height : rect.bottom + gap}px`;
        };
        const outside = event => {
            if (!popup.contains(event.target) && !anchor.contains(event.target)) close();
        };
        const escape = event => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            close();
            anchor.focus({ preventScroll: true });
        };
        closeCurrent = () => {
            closeCurrent = null;
            document.removeEventListener("pointerdown", outside, true);
            document.removeEventListener("keydown", escape);
            window.removeEventListener("resize", position);
            window.removeEventListener("scroll", position, true);
            viewport?.removeEventListener("resize", position);
            viewport?.removeEventListener("scroll", position);
            anchor.setAttribute("aria-expanded", "false");
            popup.remove();
        };
        document.addEventListener("pointerdown", outside, true);
        document.addEventListener("keydown", escape);
        window.addEventListener("resize", position);
        window.addEventListener("scroll", position, true);
        viewport?.addEventListener("resize", position);
        viewport?.addEventListener("scroll", position);
        position();
        (popup.scrollHeight > popup.clientHeight ? popup : add || popup).focus({ preventScroll: true });
    }

    function render(pact, container, options) {
        const { today, selectedDate, interactive = true, onSelect, reopen = false } = options;
        const calendar = document.createElement("div");
        calendar.className = "monthly-calendar";
        for (const day of ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]) {
            const label = document.createElement("span");
            label.className = "monthly-calendar-weekday";
            label.textContent = day;
            calendar.appendChild(label);
        }
        const start = new Date(`${pact.monthStart}T12:00:00`);
        const days = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
        const checkinDates = new Set((pact.checkins || []).map(checkin => checkin.date));
        let selectedAnchor;
        for (let index = 0; index < start.getDay(); index += 1) calendar.appendChild(document.createElement("span"));
        for (let day = 1; day <= days; day += 1) {
            const date = `${pact.monthStart.slice(0, 8)}${String(day).padStart(2, "0")}`;
            const button = document.createElement("button");
            button.type = "button"; button.className = "monthly-calendar-day"; button.textContent = day;
            if (date === today) button.classList.add("is-today");
            if (checkinDates.has(date)) button.classList.add("has-checkin");
            if (interactive && date === selectedDate) { button.classList.add("is-selected"); selectedAnchor = button; }
            if (!interactive || (pact.status === "active" && date > today)) button.disabled = true;
            if (interactive) {
                button.setAttribute("aria-label", options.formatDate(date));
                if (checkinDates.has(date) || !button.disabled && pact.status === "active") {
                    button.setAttribute("aria-haspopup", "dialog");
                    button.setAttribute("aria-expanded", "false");
                }
                button.addEventListener("click", () => {
                    onSelect?.(date);
                    calendar.querySelector(".is-selected")?.classList.remove("is-selected");
                    button.classList.add("is-selected");
                    open(pact, date, button, options);
                });
            }
            calendar.appendChild(button);
        }
        container.appendChild(calendar);
        if (reopen && selectedAnchor && !selectedAnchor.disabled) {
            requestAnimationFrame(() => {
                if (selectedAnchor.getClientRects().length) open(pact, selectedDate, selectedAnchor, options);
            });
        }
    }
    window.GymPactCheckinCalendar = { close, render };
})();
