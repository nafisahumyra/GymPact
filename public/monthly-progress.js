(() => {
    const display = new Intl.NumberFormat(undefined,{maximumFractionDigits:20});
    const half = .5;
    const limit = (value, target) => Math.max(0,Math.min(target,value));
    const tidy = value => Number(value.toPrecision(15));
    function plain(value) {
        const text = String(value);
        const [significand, exponent] = text.split("e");
        if (exponent === undefined) return text;
        const [whole, fractional = ""] = significand.split(".");
        const digits = whole + fractional;
        const position = whole.length + Number(exponent);
        return position <= 0 ? "0." + "0".repeat(-position) + digits :
            position >= digits.length ? digits + "0".repeat(position - digits.length) :
                digits.slice(0,position) + "." + digits.slice(position);
    }
    let active = null;

    function open({commitment, saveProgress, onSaved, returnFocus = document.activeElement}) {
        const target = Number(commitment?.target), saved = Number(commitment?.reportedProgress ?? 0);
        const unit = String(commitment?.unit || "").trim();
        if (active || commitment?.goalType !== "cumulative" || !Number.isFinite(target) || target <= 0 ||
            !Number.isFinite(saved) || saved < 0 || !unit) return;
        const dialog = document.createElement("dialog");
        dialog.className = "gp-month-progress";
        dialog.setAttribute("aria-labelledby","gp-month-progress-title");
        dialog.innerHTML = `
            <form class="mp-form" novalidate>
              <h2 id="gp-month-progress-title" tabindex="-1" autofocus>Update progress</h2>
              <section class="mp-control" aria-label="Update progress">
                <div class="mp-header">
                  <label for="mp-value"></label>
                  <output class="mp-percentage" for="mp-value mp-slider" aria-live="polite"></output>
                </div>
                <div class="mp-row">
                  <button class="mp-step mp-minus" type="button">−</button>
                  <div class="mp-value-group">
                    <input class="mp-current" id="mp-value" type="text" inputmode="decimal" spellcheck="false" autocomplete="off" maxlength="40" aria-describedby="mp-error">
                    <span class="mp-target"><span></span></span>
                  </div>
                  <button class="mp-step mp-plus" type="button">+</button>
                </div>
                <div class="mp-range-wrap">
                  <input class="mp-slider" id="mp-slider" type="range" min="0" step="any">
                  <div class="mp-scale" aria-hidden="true"><span>0</span><span></span><span></span></div>
                </div>
                <p id="mp-error" class="mp-error" role="status" hidden></p>
              </section>
              <div class="mp-note">
                <label for="mp-note">Note <span>(optional)</span></label>
                <textarea id="mp-note" placeholder="How did it go?" rows="3" maxlength="1000"></textarea>
              </div>
              <div class="mp-actions">
                <button class="mp-cancel" type="button">Cancel</button>
                <button class="mp-save" type="submit">Save update</button>
              </div>
              <p class="mp-error mp-save-error" role="alert" hidden></p>
            </form>`;
        const q = selector => dialog.querySelector(selector);
        const form = q("form"), input = q("#mp-value"), slider = q("#mp-slider"), note = q("#mp-note");
        const minus = q(".mp-minus"), plus = q(".mp-plus"), save = q(".mp-save"), cancel = q(".mp-cancel");
        const error = q("#mp-error"), saveError = q(".mp-save-error"), heading = q("h2");
        const valueGroup = q(".mp-value-group"), targetLabel = q(".mp-target"), targetTextNode = q(".mp-target span");
        const miles = /^(mi|mile|miles)$/i.test(unit);
        const savedText = plain(saved), targetText = plain(target);
        const decimals = value => value.split(".")[1]?.length || 0;
        // Accept legacy precision unchanged. Other units remain free-form,
        // just as they are in the monthly pact setup.
        const precision = miles ? Math.max(1,decimals(savedText),decimals(targetText)) : null;
        const requestIds = new Map();
        let draft = saved, beforeEdit = saved, busy = false;
        q(".mp-header label").textContent = `Progress · ${unit}`;
        input.setAttribute("aria-label",`Current progress in ${unit}`);
        slider.max = String(target);
        slider.setAttribute("aria-label",`Progress slider in ${unit}, half-unit increments`);
        minus.setAttribute("aria-label",`Decrease progress by 1 ${miles ? "mile" : unit}`);
        plus.setAttribute("aria-label",`Increase progress by 1 ${miles ? "mile" : unit}`);
        targetTextNode.textContent = `/ ${display.format(target)} ${unit}`;
        targetLabel.title = targetTextNode.textContent;
        q(".mp-scale span:nth-child(2)").textContent = display.format(target / 2);
        q(".mp-scale span:last-child").textContent = `${display.format(target)} ${unit}`;

        function parse() {
            const written = input.value.trim().replace(",",".");
            if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(written)) return null;
            const value = Number(written);
            if (!Number.isFinite(value) || value < 0) return null;
            if (value === saved && written === savedText) return value;
            return value <= target && (precision === null || decimals(written) <= precision) ? value : null;
        }
        function updateSave() {
            const value = parse();
            save.disabled = busy || value === null || (value === saved && !note.value.trim());
        }
        function fitTarget() {
            if (!valueGroup.clientWidth) return;
            targetLabel.style.removeProperty("--mp-target-fit");
            const gap = parseFloat(getComputedStyle(valueGroup).columnGap) || 0;
            const available = valueGroup.clientWidth - input.getBoundingClientRect().width - gap;
            const natural = targetTextNode.getBoundingClientRect().width;
            if (natural > available) {
                const size = parseFloat(getComputedStyle(targetLabel).fontSize);
                targetLabel.style.setProperty("--mp-target-fit",`${Math.max(9,Math.floor(size * available / natural * 10) / 10)}px`);
            }
        }
        function render({keepText = false} = {}) {
            if (!keepText) input.value = plain(draft);
            input.style.setProperty("--mp-value-width",`${Math.max(1,.16 + [...input.value].reduce((width,char) => width + (/[.,]/.test(char) ? .28 : .61),0))}em`);
            fitTarget();
            const invalid = parse() === null;
            input.setAttribute("aria-invalid",String(invalid));
            error.hidden = !invalid;
            if (invalid) error.textContent = `Enter a value from 0 to ${display.format(target)}${precision === null ? "" : `, with up to ${precision} decimal ${precision === 1 ? "place" : "places"}`}.`;
            slider.value = String(limit(draft,target));
            slider.style.setProperty("--percent",`${limit(draft,target) / target * 100}%`);
            slider.setAttribute("aria-valuetext",`${display.format(draft)} ${unit} of ${display.format(target)}`);
            q(".mp-percentage").textContent = `${Math.round(draft / target * 100)}% complete`;
            minus.disabled = busy || draft <= 0;
            plus.disabled = busy || draft >= target;
            updateSave();
        }
        function change(value) {
            draft = limit(tidy(value),target);
            saveError.hidden = true;
            render();
        }
        minus.onclick = () => change(draft - 1);
        plus.onclick = () => change(draft + 1);
        slider.oninput = () => {
            const position = Number(slider.value);
            change(position >= target ? target : Math.round(position / half) * half);
        };
        slider.onkeydown = event => {
            const direction = {ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[event.key];
            const position = limit(draft,target) / half;
            if (direction) {
                event.preventDefault();
                change((direction > 0 ? Math.floor(position + 1e-8) + 1 : Math.ceil(position - 1e-8) - 1) * half);
            } else if (["Home","End","PageUp","PageDown"].includes(event.key)) {
                event.preventDefault();
                change(event.key === "Home" ? 0 : event.key === "End" ? target :
                    (Math.round(position) + (event.key === "PageUp" ? 5 : -5)) * half);
            }
        };
        input.onfocus = () => { beforeEdit = draft; input.select(); };
        input.oninput = () => {
            const value = parse();
            if (value !== null) draft = value;
            saveError.hidden = true;
            render({keepText:true});
        };
        input.onblur = () => render({keepText:parse() === null});
        input.onkeydown = event => {
            if (event.isComposing) return;
            if (event.key === "Enter") {
                event.preventDefault();
                if (parse() !== null) input.blur();
            } else if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                draft = beforeEdit;
                render();
                input.blur();
            }
        };
        note.oninput = () => { saveError.hidden = true; updateSave(); };
        const dismiss = () => { if (!busy) dialog.close(); };
        cancel.onclick = dismiss;
        dialog.addEventListener("cancel",event => { event.preventDefault(); dismiss(); });
        dialog.addEventListener("click",event => {
            if (event.target !== dialog) return;
            const bounds = dialog.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right ||
                event.clientY < bounds.top || event.clientY > bounds.bottom) dismiss();
        });
        const viewport = window.visualViewport;
        const resize = new ResizeObserver(fitTarget);
        function fit() {
            if (!viewport || viewport.scale !== 1) return;
            dialog.style.setProperty("--mp-viewport",`${Math.max(1,viewport.height - 24)}px`);
            dialog.style.top = `${viewport.offsetTop}px`;
            dialog.style.bottom = `${Math.max(0,innerHeight - viewport.height - viewport.offsetTop)}px`;
        }
        dialog.addEventListener("close",() => {
            active = null;
            resize.disconnect();
            viewport?.removeEventListener("resize",fit);
            viewport?.removeEventListener("scroll",fit);
            dialog.remove();
            returnFocus?.focus({preventScroll:true});
        },{once:true});
        form.addEventListener("submit",async event => {
            event.preventDefault();
            // Enter in a field, blur, and slider changes must never submit.
            if (event.submitter !== save || busy || save.disabled) return;
            const reportedProgress = parse(), text = note.value.trim();
            if (reportedProgress === null) return;
            const key = JSON.stringify([reportedProgress,text]);
            if (!requestIds.has(key)) requestIds.set(key,crypto.randomUUID());
            busy = true;
            input.readOnly = note.readOnly = slider.disabled = cancel.disabled = true;
            save.textContent = "Saving…";
            saveError.hidden = true;
            render({keepText:true});
            let result;
            try { result = await saveProgress({reportedProgress,note:text,requestId:requestIds.get(key)}); }
            catch (failure) {
                saveError.textContent = failure.message || "We couldn’t save that progress update. Please try again.";
                saveError.hidden = false;
                busy = false;
                input.readOnly = note.readOnly = slider.disabled = cancel.disabled = false;
                save.textContent = "Save update";
                render({keepText:true});
                return;
            }
            dialog.close();
            try { await onSaved?.(result); }
            catch { console.warn("Monthly progress saved; view refresh deferred."); }
        });
        active = dialog;
        document.body.append(dialog);
        render();
        dialog.showModal();
        fit();
        fitTarget();
        resize.observe(valueGroup);
        viewport?.addEventListener("resize",fit);
        viewport?.addEventListener("scroll",fit);
        heading.focus({preventScroll:true});
    }
    window.GymPactMonthlyProgress = {open};
})();
