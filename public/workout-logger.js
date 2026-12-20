/* Inline Lucide 1.17.0 SVG geometry from the approved preview.
 * License: assets/workout-logger-icon-license.txt
 */
(() => {
    "use strict";
    const imageBase = new URL("assets/gp-images/",document.currentScript.src);
    const muscles = ["Abs","Back","Biceps","Chest","Legs","Shoulders","Triceps"];
    const activityImages = new Map(Object.entries({
        Abs:"Ab.png", Back:"back.png", Biceps:"Bicep.png", Chest:"chest.png",
        Legs:"Leg.png", Shoulders:"shoulder.png?v=2", Triceps:"triecep.png",
        boxing:"Boxing.png", cardio:"Cardio.png", hiit:"HIIT.png",
        pullups:"Pullup.png", pushups:"pushup.png"
    }));
    const builtins = [
        {id:"boxing",name:"Boxing",family:"time"}, {id:"cardio",name:"Cardio",family:"cardio"},
        {id:"hiit",name:"HIIT",family:"time"}, {id:"pullups",name:"Pullups",family:"repetitions"},
        {id:"pushups",name:"Pushups",family:"repetitions"}
    ];
    const duration = {id:"duration",name:"Workout duration",family:"time"};
    const minutes = ["minutes","Minutes","min"], miles = ["miles","Miles","mi"], km = ["kilometers","Kilometers","km"];
    const units = {time:[minutes],distance:[miles,km],cardio:[miles,km,minutes],repetitions:[["reps","Reps","reps"],["sets","Sets","sets"],["sets_reps","Sets × reps",""]]};
    const paths = {
        x:"M18 6 6 18M6 6l12 12", plus:"M12 5v14M5 12h14", check:"m20 6-11 11-5-5",
        "circle-check":'<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
        left:"m12 19-7-7 7-7m-7 7h14", right:"M5 12h14m-7-7 7 7-7 7",
        activity:"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",
        camera:'<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>',
        notes:'<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/><path d="M2 6h4M2 10h4M2 14h4M2 18h4"/><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/>'
    };
    const icon = (name, size = "") => {
        const path = paths[name] || paths.activity;
        return `<svg class="wl-icon ${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path.startsWith("<") ? path : `<path d="${path}"/>`}</svg>`;
    };
    const tidy = value => value.trim().replace(/\s+/g," ");
    const distance = unit => unit === "miles" || unit === "kilometers";
    const valid = (value,unit) => value === "" || (
        (distance(unit) ? /^(?:\d+(?:\.\d*)?|\.\d+)$/ : /^\d+$/).test(value) &&
        Number(value) > 0 && (distance(unit) ? Number.isFinite(Number(value)) : Number.isSafeInteger(Number(value)))
    );
    const select = (options,value,label,className,change) => {
        const element = document.createElement("select");
        element.className = className;
        element.setAttribute("aria-label",label);
        options.forEach(([id,text]) => element.add(new Option(text,id)));
        element.value = value;
        element.onchange = () => change(element.value);
        return element;
    };
    const element = (tag,className,text) => {
        const node = document.createElement(tag);
        node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };
    function activityImage(id) {
        const filename = activityImages.get(id);
        if (!filename) return null;
        const image = element("img","wl-activity-image");
        image.alt = "";
        image.decoding = "async";
        image.src = new URL(filename,imageBase).href;
        return image;
    }
    const number = (value, unit) => Number(value).toLocaleString(undefined,{maximumFractionDigits:distance(unit) ? 6 : 0});
    function describeMeasurement(row, activities = []) {
        const activity = row.activityId === "duration" ? "Total time" : activities.find(a => a.id === row.activityId)?.name;
        const unit = Object.values(units).flat().find(([value]) => value === row.unit)?.[2] ?? row.unit;
        const amount = row.unit === "sets_reps"
            ? `${number(row.amount)} × ${number(row.repsPerSet)} reps`
            : `${number(row.amount,row.unit)} ${unit}`;
        return activity ? `${activity} · ${amount}` : amount;
    }

    async function preparePhoto(file) {
        const url = URL.createObjectURL(file);
        try {
            const image = new Image();
            image.src = url;
            await image.decode();
            const scale = Math.min(1, 1024 / Math.max(image.width,image.height));
            let width = Math.max(1,Math.round(image.width * scale));
            let height = Math.max(1,Math.round(image.height * scale));
            const canvas = document.createElement("canvas");
            let quality = .75;
            for (;;) {
                canvas.width = width;
                canvas.height = height;
                canvas.getContext("2d").drawImage(image,0,0,width,height);
                const result = await new Promise(resolve => canvas.toBlob(resolve,"image/jpeg",quality));
                if (!result) throw new Error("Unreadable photo");
                if (result.size <= 500 * 1024) return result;
                if (quality > .46) quality -= .1;
                else {
                    width = Math.max(1,Math.round(width * .75));
                    height = Math.max(1,Math.round(height * .75));
                    quality = .75;
                }
            }
        } finally { URL.revokeObjectURL(url); }
    }

    let current = null;
    function open({userId, environment = "production", initialActivity, workout, localDate, onSave, returnFocus} = {}) {
        if (current || !userId) return;
        const issuer = returnFocus || document.activeElement;
        const requestId = crypto.randomUUID();
        const storeKey = `gymPactWorkoutActivities:${environment}:${userId}`;
        const savedActivities = new Map();
        try {
            for (const activity of JSON.parse(localStorage.getItem(storeKey) || "[]")) {
                if (activity?.id && activity.name && ["time","distance","repetitions"].includes(activity.family)) savedActivities.set(activity.id,activity);
            }
        } catch { /* Storage may be disabled. */ }
        const choices = new Map([...builtins.map(a => [a.id,a]), ...savedActivities]);
        for (const activity of workout?.workout_activities || []) choices.set(activity.id,activity);
        const selected = new Set(workout?.workout_activities?.map(a => a.id) ?? []);
        const selectedMuscles = new Set(workout?.muscles || []);
        const rows = new Map();
        const cache = new Map();
        const freshRow = id => ({id,unit:units[(choices.get(id) || duration).family][0][0],amount:"",each:""});
        if (!workout) rows.set(duration.id,freshRow(duration.id));
        for (const row of workout?.measurements || []) rows.set(row.activityId,{id:row.activityId,unit:row.unit,amount:String(row.amount),each:String(row.repsPerSet ?? "")});
        for (const id of selected) if (!rows.has(id)) rows.set(id,freshRow(id));
        if (initialActivity && choices.has(initialActivity)) {
            // A completed exercise tracker has already logged its direct reps.
            // Seed the activity, not a second copy of those repetitions.
            selected.add(initialActivity);
            rows.set(initialActivity,freshRow(initialActivity));
        }
        let page = 1, photo = null, photoUrl = "", photoVersion = 0, preparing = false, saving = false;
        let draftIcon = "";
        const modal = element("dialog","gp-workout-logger");
        modal.dataset.step = "1";
        modal.setAttribute("aria-labelledby","wl-heading");
        const notesSection = `<section class="wl-section wl-notes-section">
            <div class="wl-section-head"><h2 class="wl-notes-head">${icon("notes")}<label for="wl-notes">Workout notes</label></h2><span class="wl-help">Optional</span></div>
            <textarea class="wl-notes" id="wl-notes" data-wl="notes" placeholder="How did it go? Add highlights or anything to remember." rows="3"></textarea>
        </section>`;
        modal.innerHTML = `
          <div class="wl-body">
            <header class="wl-header">
              <div class="wl-header-row"><h1 id="wl-heading" data-wl="heading" tabindex="-1" autofocus>${workout ? "Edit workout" : "Add workout"}</h1><span class="wl-number" data-wl="number" aria-live="polite" ${workout ? "hidden" : ""}>1 of 2</span><button type="button" class="wl-ghost wl-close" data-wl="close" aria-label="Close workout logger">×</button></div>
              <div class="wl-track" aria-hidden="true" ${workout ? "hidden" : ""}><span></span><span></span></div>
            </header>
            <div data-panel="1">
              ${workout && localDate ? `<section class="wl-section">
                <div class="wl-section-head"><h2><label for="wl-date">Workout date and time</label></h2><span class="wl-help" id="wl-time-zone">New York time</span></div>
                <input id="wl-date" type="datetime-local" data-wl="date" aria-describedby="wl-time-zone">
              </section>` : ""}
              <section class="wl-section" aria-label="Workout activities">
                <div class="wl-section-head"><h2>Muscle groups</h2><span class="wl-help">Select all that apply</span></div>
                <div class="wl-muscles" data-wl="muscles"></div>
                <div class="wl-section-head wl-activities-heading"><h2>Activities</h2></div>
                <div class="wl-chips" data-wl="activities"></div>
                <p class="wl-selection wl-help" data-wl="selection" aria-live="polite"></p>
              </section>
              <section class="wl-section">
                <div class="wl-section-head"><h2>Workout details</h2><span class="wl-help">Optional</span></div>
                <div class="wl-details" data-wl="details"></div>
              </section>
              ${workout ? notesSection : ""}
            </div>
            <div data-panel="2" hidden>
              <section class="wl-section" aria-label="Workout summary">
                <h2>Workout summary</h2><p class="wl-session-name" data-wl="summary"></p><div class="wl-measures" data-wl="measures"></div>
              </section>
              <section class="wl-section" data-wl="photo-section" aria-label="Proof photo">
                <div class="wl-section-head"><h2>Proof photo</h2></div>
                <div class="wl-photo-row">
                  <button class="wl-photo" data-wl="photo" type="button" aria-label="Add proof photo, required">
                    <span class="wl-photo-icon" data-wl="symbol">${icon("camera","wl-large")}</span>
                    <img alt="Selected workout proof" data-wl="image" hidden>
                    <span class="wl-grow"><strong data-wl="photo-title"></strong><span class="wl-help" data-wl="photo-help"></span></span>
                    <span class="wl-photo-plus" data-wl="photo-plus">${icon("plus")}</span>
                  </button>
                  <button class="wl-ghost" data-wl="remove-photo" aria-label="Remove proof photo" type="button" hidden>${icon("x","wl-small")}</button>
                </div>
                <input type="file" accept="image/*" hidden data-wl="file" aria-label="Select proof photo">
                <p class="wl-notice" data-wl="photo-error" role="alert"></p>
              </section>
              ${workout ? "" : notesSection}
            </div>
            <footer class="wl-footer">
              <div class="wl-actions">
                <button type="button" class="wl-back" data-wl="back" hidden>${icon("left")}Back</button>
                <button type="button" class="wl-primary" data-wl="continue" ${workout ? "hidden" : ""}>Continue${icon("right")}</button>
                <button type="button" class="wl-primary" data-wl="save" ${workout ? "" : "hidden"}>${workout ? "Save changes" : "Save workout"}</button>
              </div>
              <p class="wl-status" data-wl="status" aria-live="polite"></p><p class="wl-notice" data-wl="error" role="alert"></p>
            </footer>
          </div>
          <div class="wl-shade" data-wl="shade" hidden>
            <div class="wl-custom" role="dialog" aria-modal="true" aria-labelledby="wl-custom-title">
              <h2 id="wl-custom-title">New activity</h2>
              <label for="wl-name">Name</label><input id="wl-name" data-wl="name" type="text" maxlength="40" placeholder="e.g. Swimming" autocomplete="off">
              <label for="wl-family">Measure with</label><select id="wl-family" data-wl="family"><option value="time">Time · minutes</option><option value="distance">Distance · miles, km</option><option value="repetitions">Repetitions · reps, sets</option></select>
              <fieldset class="wl-custom-icons"><legend>Choose an icon <span class="wl-help">Optional</span></legend><div class="wl-muscles" data-wl="icon-choices"></div></fieldset>
              <p class="wl-notice" data-wl="activity-error" role="alert"></p>
              <button type="button" class="wl-primary" data-wl="add">Add activity</button>
              <button type="button" class="wl-cancel" data-wl="cancel">Cancel</button>
            </div>
          </div>`;
        const $ = name => modal.querySelector(`[data-wl="${name}"]`);
        const body = modal.querySelector(".wl-body");
        const addExercise = element("button","wl-add");
        addExercise.type = "button";
        addExercise.setAttribute("aria-haspopup","dialog");
        addExercise.innerHTML = icon("plus") + "<span>Add exercise</span>";
        $("notes").value = workout?.notes || "";
        $("photo-section").hidden = !!workout;
        if (workout && localDate) $("date").value = localDate.value;

        function toggleActivity(id, enabled) {
            if (enabled) {
                selected.add(id);
                if (!rows.has(id)) rows.set(id,cache.get(id) || freshRow(id));
            } else {
                selected.delete(id);
                if (rows.has(id)) cache.set(id,rows.get(id));
                rows.delete(id);
            }
        }
        const selectedNames = () => [...selectedMuscles, ...[...selected].map(id => choices.get(id).name)];
        function renderSelection(focusId) {
            const createButton = (id, name, isMuscle) => {
                const group = isMuscle ? selectedMuscles : selected;
                const button = element("button",isMuscle ? "wl-tile" : "wl-chip");
                button.type = "button";
                button.dataset.choice = id;
                button.setAttribute("aria-pressed",String(group.has(id)));
                const customIcon = choices.get(id)?.iconMuscle;
                const image = activityImage(id) || (muscles.includes(customIcon) ? activityImage(customIcon) : null);
                if (image) button.append(image); else button.innerHTML = icon("activity");
                button.append(element("span","",name));
                if (!isMuscle && group.has(id)) button.insertAdjacentHTML("beforeend",icon("check","wl-small"));
                button.onclick = () => {
                    if (isMuscle) {
                        if (group.has(id)) group.delete(id); else group.add(id);
                    } else toggleActivity(id,!group.has(id));
                    renderSelection(id);
                    if (!isMuscle) renderDetails();
                };
                return button;
            };
            $("muscles").replaceChildren(...muscles.map(name => createButton(name,name,true)));
            $("activities").replaceChildren(...[...choices.values()].map(a => createButton(a.id,a.name,false)), addExercise);
            $("selection").textContent = selectedNames().join(" · ") || "Select at least one muscle group or activity";
            if (focusId) [...modal.querySelectorAll("[data-choice]")].find(b => b.dataset.choice === focusId)?.focus({preventScroll:true});
            updateControls();
        }
        function renderDetails() {
            const nodes = [];
            for (const [id,row] of rows) {
                const activity = choices.get(id) || duration;
                const top = element("div","wl-row"), bottom = element("div","wl-row");
                const available = [duration, ...choices.values()].filter(a => a.id === id || !rows.has(a.id));
                top.append(select(available.map(a => [a.id,a.name]),id,"Measurement activity","wl-detail-name wl-grow",next => {
                    cache.set(id,row);
                    if (id !== duration.id) selected.delete(id);
                    const replacement = cache.get(next) || freshRow(next);
                    const entries = [...rows].map(([key,value]) => key === id ? [next,replacement] : [key,value]);
                    rows.clear(); entries.forEach(([key,value]) => rows.set(key,value));
                    if (next !== duration.id) selected.add(next);
                    renderSelection(); renderDetails();
                    [...modal.querySelectorAll(".wl-detail-name")].find(el => el.value === next)?.focus({preventScroll:true});
                }));
                const remove = element("button","wl-ghost");
                remove.type = "button";
                remove.setAttribute("aria-label",`Remove ${activity.name} measurement`);
                remove.innerHTML = icon("x","wl-small");
                remove.onclick = () => {
                    toggleActivity(id,false);
                    renderSelection(); renderDetails();
                    ([...modal.querySelectorAll("[data-choice]")].find(b => b.dataset.choice === id) || $("heading")).focus({preventScroll:true});
                };
                top.append(remove);
                const input = (key,label,placeholder) => {
                    const control = element("input","wl-grow");
                    control.type = "text";
                    control.inputMode = distance(row.unit) && key === "amount" ? "decimal" : "numeric";
                    control.autocomplete = "off";
                    control.setAttribute("aria-label",`${activity.name} ${label}`);
                    control.placeholder = placeholder;
                    control.maxLength = 16;
                    control.value = row[key];
                    control.oninput = () => {
                        row[key] = control.value.trim().replace(",",".");
                        delete row.distanceKm;
                        updateControls();
                    };
                    return control;
                };
                bottom.append(input("amount",row.unit === "sets_reps" ? "sets" : "amount",row.unit === "sets_reps" ? "Sets" : "Amount"));
                if (row.unit === "sets_reps") bottom.append(element("span","wl-help","×"),input("each","reps per set","Reps"));
                if (units[activity.family].length === 1) bottom.append(element("span","wl-fixed-unit","minutes"));
                else bottom.append(select(units[activity.family],row.unit,`${activity.name} measurement unit`,"wl-unit",next => {
                    if (distance(row.unit) && distance(next) && row.amount && valid(row.amount,row.unit)) {
                        row.distanceKm ??= Number(row.amount) * (row.unit === "miles" ? 1.609344 : 1);
                        row.amount = (next === "miles" ? row.distanceKm / 1.609344 : row.distanceKm)
                            .toLocaleString("en-US",{useGrouping:false,maximumSignificantDigits:8});
                    } else { row.amount = ""; delete row.distanceKm; }
                    row.unit = next; row.each = "";
                    renderDetails();
                    [...modal.querySelectorAll(".wl-unit")].find(el => el.getAttribute("aria-label") === `${activity.name} measurement unit`)?.focus({preventScroll:true});
                }));
                const detail = element("div","wl-detail");
                detail.append(top,bottom); nodes.push(detail);
            }
            $("details").replaceChildren(...nodes);
            updateControls();
        }
        const validDetails = () => [...rows.values()].every(row => valid(row.amount,row.unit) &&
            (row.unit !== "sets_reps" || (!row.amount && !row.each) || (!!row.amount && !!row.each && valid(row.each,"reps") && Number.isSafeInteger(Number(row.amount) * Number(row.each)))));
        const measurements = () => [...rows.values()].filter(row => row.amount).map(row => ({
            activityId:row.id, unit:row.unit,
            amount:row.distanceKm !== undefined ? row.distanceKm / (row.unit === "miles" ? 1.609344 : 1) : Number(row.amount),
            ...(row.unit === "sets_reps" ? {repsPerSet:Number(row.each)} : {})
        }));
        function updateControls() {
            const hasSelection = selected.size + selectedMuscles.size > 0;
            $("continue").disabled = !hasSelection;
            $("save").disabled = saving || preparing || (!workout && !photo) || !hasSelection || !validDetails();
            $("back").disabled = saving;
            $("close").disabled = saving;
            $("save").textContent = saving ? "Saving…" : workout ? "Save changes" : "Save workout";
            $("status").textContent = !validDetails() ? "Enter positive amounts. Sets and reps must be whole numbers."
                : page === 2 && preparing ? "Preparing photo…" : page === 2 && !workout && !photo ? "Add a proof photo to save" : "";
        }
        function changePage(next) {
            if (next === 2 && (!selectedNames().length || !validDetails())) return;
            page = next;
            modal.dataset.step = String(page);
            modal.querySelectorAll("[data-panel]").forEach(panel => panel.hidden = panel.dataset.panel !== String(page));
            $("number").textContent = `${page} of 2`;
            $("back").hidden = $("save").hidden = page === 1;
            $("continue").hidden = page === 2;
            const measured = measurements(), used = new Set(measured.map(row => row.activityId));
            const names = [...selectedMuscles,...[...selected].filter(id => !used.has(id)).map(id => choices.get(id).name)];
            $("summary").textContent = names.join(" · ");
            $("summary").hidden = !names.length;
            $("measures").replaceChildren(...measured.map(row => element("span","",describeMeasurement(row,[...choices.values()]))));
            $("error").textContent = "";
            updateControls();
            body.scrollTop = 0;
            $("heading").focus({preventScroll:true});
        }
        $("continue").onclick = () => changePage(2);
        $("back").onclick = () => changePage(1);
        function renderIconChoices() {
            $("icon-choices").replaceChildren(...["",...muscles].map(name => {
                const option = element("button","wl-tile");
                option.type = "button";
                option.setAttribute("aria-pressed",String(name === draftIcon));
                const image = activityImage(name);
                if (image) option.append(image); else option.innerHTML = icon("activity");
                option.append(element("span","",name || "Default"));
                option.onclick = () => {
                    draftIcon = name;
                    for (const button of $("icon-choices").children) button.setAttribute("aria-pressed",String(button === option));
                };
                return option;
            }));
        }
        addExercise.onclick = () => {
            $("name").value = ""; $("family").value = "time"; $("activity-error").textContent = "";
            draftIcon = "";
            renderIconChoices();
            $("shade").hidden = false; body.inert = true; $("name").focus({preventScroll:true});
        };
        function dismissActivity(focusId) {
            $("shade").hidden = true; body.inert = false;
            const choice = [...modal.querySelectorAll("[data-choice]")].find(b => b.dataset.choice === focusId);
            (choice || addExercise).focus({preventScroll:true});
        }
        $("shade").onclick = e => { if (e.target === $("shade")) dismissActivity(); };
        $("cancel").onclick = () => dismissActivity();
        $("name").onkeydown = e => {
            if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); $("add").click(); }
        };
        $("add").onclick = () => {
            const name = tidy($("name").value);
            if (!name) { $("activity-error").textContent = "Enter an activity name."; $("name").focus(); return; }
            if ([duration.name,...muscles].some(label => label.toLowerCase() === name.toLowerCase())) {
                $("activity-error").textContent = "That name is already used. Choose another activity name."; return;
            }
            let activity = [...choices.values()].find(a => a.name.toLowerCase() === name.toLowerCase());
            if (activity && builtins.includes(activity)) {
                $("activity-error").textContent = "That activity is already in the list."; return;
            }
            if (!activity) {
                if (choices.size >= 50) { $("activity-error").textContent = "You’ve reached the activity limit."; return; }
                activity = {id:crypto.randomUUID(),name,family:$("family").value,...(draftIcon ? {iconMuscle:draftIcon} : {})};
                choices.set(activity.id,activity);
                savedActivities.set(activity.id,activity);
                try { localStorage.setItem(storeKey,JSON.stringify([...savedActivities.values()])); } catch { /* Keep the current draft usable. */ }
            }
            toggleActivity(activity.id,true); renderSelection(); renderDetails(); dismissActivity(activity.id);
        };
        function renderPhoto() {
            const attached = !!photo;
            modal.querySelector(".wl-photo-row").classList.toggle("wl-attached",attached);
            $("photo").setAttribute("aria-label",attached ? "Replace proof photo" : "Add proof photo, required");
            $("photo-title").innerHTML = attached ? icon("circle-check","wl-small") + "Photo attached" : 'Add proof photo<span class="wl-required" aria-hidden="true">*</span>';
            $("photo-help").textContent = attached ? "Replace photo" : "Camera or photo library";
            $("symbol").hidden = $("photo-plus").hidden = attached;
            $("image").hidden = $("remove-photo").hidden = !attached;
            if (attached) $("image").src = photoUrl; else $("image").removeAttribute("src");
            updateControls();
        }
        $("photo").onclick = () => { if (!saving) $("file").click(); };
        $("remove-photo").onclick = () => {
            photoVersion++; preparing = false; photo = null; URL.revokeObjectURL(photoUrl); photoUrl = "";
            $("photo-error").textContent = ""; renderPhoto(); $("photo").focus();
        };
        $("file").onchange = async () => {
            const file = $("file").files[0];
            if (!file) return;
            $("file").value = "";
            const version = ++photoVersion;
            $("photo-error").textContent = ""; preparing = true; updateControls();
            try {
                const prepared = await preparePhoto(file);
                if (version !== photoVersion) return;
                URL.revokeObjectURL(photoUrl); photo = prepared; photoUrl = URL.createObjectURL(photo);
            } catch {
                if (version === photoVersion) $("photo-error").textContent = "Couldn’t read that picture. Try choosing another photo.";
            } finally {
                if (version === photoVersion) { preparing = false; renderPhoto(); }
            }
        };
        const dismiss = () => { if (!saving) modal.close(); };
        $("close").onclick = dismiss;
        modal.addEventListener("cancel",e => {
            e.preventDefault();
            if (!$("shade").hidden) dismissActivity(); else dismiss();
        });
        modal.addEventListener("click",e => { if (e.target === modal && !body.contains(e.target)) {
            const rect = modal.getBoundingClientRect();
            if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dismiss();
        } });
        const viewport = window.visualViewport;
        const fitViewport = () => {
            if (!viewport || viewport.scale !== 1) return;
            modal.style.setProperty("--wl-viewport",`${Math.max(1,viewport.height - 24)}px`);
            modal.style.top = `${viewport.offsetTop}px`;
            modal.style.bottom = `${Math.max(0,innerHeight - viewport.height - viewport.offsetTop)}px`;
        };
        function release() {
            current = null; photoVersion++; URL.revokeObjectURL(photoUrl);
            viewport?.removeEventListener("resize",fitViewport);
            viewport?.removeEventListener("scroll",fitViewport);
            modal.remove(); if (issuer?.isConnected) issuer.focus({preventScroll:true});
        }
        modal.addEventListener("close",release,{once:true});
        $("save").onclick = async () => {
            if (saving || preparing || !validDetails() || (!workout && !photo) || !selectedNames().length) return;
            const sessionToken = sessionStorage.getItem("gymPactSessionToken");
            if (!sessionToken) { $("error").textContent = "Unlock GymPact again before saving."; return; }
            const dateField = $("date");
            const loggedAt = dateField && dateField.value !== localDate.value ? localDate.parse(dateField.value) : workout?.logged_at;
            if (workout && (!loggedAt || new Date(loggedAt) > new Date())) { $("error").textContent = "Choose a valid date that isn’t in the future."; return; }
            const payload = {
                sessionToken,userId,dataEnvironment:environment,muscles:[...selectedMuscles],
                activities:[...selected].map(id => choices.get(id)),measurements:measurements(),notes:$("notes").value.trim()
            };
            let request, saved;
            if (workout) request = {...payload,workoutId:workout.id,loggedAt};
            else {
                request = new FormData();
                for (const [key,value] of Object.entries({...payload,requestId})) request.append(key,typeof value === "string" ? value : JSON.stringify(value));
                request.append("photo",photo,"workout-proof.jpg");
            }
            saving = true; $("error").textContent = ""; updateControls();
            const activePanel = modal.querySelector(`[data-panel="${page}"]`);
            activePanel.inert = true;
            try {
                const {data,error} = await window.GymPactSupabase.getClient().functions.invoke(workout ? "edit-workout" : "create-workout",{body:request});
                if (error) throw new Error((await error.context?.json?.().catch(() => null))?.error || "Couldn’t save the workout. Try again.");
                if (data?.error || !data?.workout) throw new Error(data?.error || "Couldn’t save the workout. Try again.");
                saved = data;
            } catch (error) { $("error").textContent = error.message || "Couldn’t save the workout. Try again."; }
            finally {
                saving = false; activePanel.inert = false; updateControls();
            }
            if (saved) {
                modal.close();
                try { await onSave?.(saved); } catch { /* A refresh failure does not undo a save. */ }
            }
        };
        current = { close:dismiss };
        document.body.append(modal);
        renderSelection(); renderDetails(); renderPhoto();
        modal.showModal();
        fitViewport();
        viewport?.addEventListener("resize",fitViewport);
        viewport?.addEventListener("scroll",fitViewport);
        $("heading").focus({preventScroll:true});
    }

    async function remove(workout, userId, environment) {
        const {error,data} = await window.GymPactSupabase.getClient().functions.invoke("edit-workout",{body:{
            action:"delete",workoutId:workout.id,userId,dataEnvironment:environment,
            sessionToken:sessionStorage.getItem("gymPactSessionToken")
        }});
        if (error || !data?.deleted) throw new Error("Couldn’t delete that workout. Try again.");
    }
    function activityLabels(workout, parseMuscles) {
        const names = parseMuscles(workout.muscles);
        if (!Array.isArray(workout.workout_activities)) return names;
        const measured = new Set(workout.measurements?.map(m => m.activityId));
        return [...names,...workout.workout_activities.filter(a => !measured.has(a.id)).map(a => a.name)];
    }
    function editDate(original) {
        const formatter = new Intl.DateTimeFormat("en-CA",{
            timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"
        });
        const format = date => {
            const p = Object.fromEntries(formatter.formatToParts(date).map(part => [part.type,part.value]));
            return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
        };
        return {value:format(new Date(original)),parse(value) {
            if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
            const wall = Date.parse(value + "Z");
            if (!Number.isFinite(wall)) return null;
            let guess = wall;
            for (let attempt = 0; attempt < 3; attempt++) {
                const visible = format(new Date(guess));
                if (visible === value) return new Date(guess).toISOString();
                guess += wall - Date.parse(visible + "Z");
            }
            return null;
        }};
    }
    window.GymPactWorkoutLogger = {open,remove,describeMeasurement,activityLabels,editDate};
})();
