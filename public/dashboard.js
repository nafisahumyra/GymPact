const currentUser = localStorage.getItem("currentUser") || "Athlete";
let savedHomeGreetingName = String(localStorage.getItem("currentUser") || "").trim();
const homeGreetingLine = document.getElementById("home-greeting-line");
const homeGreetingName = document.getElementById("home-greeting-name");

function refreshHomeGreeting() {
    if (!homeGreetingLine || !homeGreetingName) return;

    const hour = new Date().getHours();
    homeGreetingLine.textContent = hour < 12
        ? "Good morning,"
        : hour <= 17
            ? "Good afternoon,"
            : "Good evening,";

    homeGreetingName.textContent = savedHomeGreetingName;
    homeGreetingName.hidden = !savedHomeGreetingName;
}

document.addEventListener("pointerdown", event => {
    if (homeTodayPopup && !homeTodayList?.contains(event.target)) closeHomeTodayPopup();
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && homeTodayPopup) closeHomeTodayPopup({ returnFocus: homeTodayList?.contains(document.activeElement) });
});





let currentChallenge = null;
let currentChallengeLoaded = false;
let currentChallengeLoadError = false;
let weeklyPactCandidate = null;
let weeklyRenewalCandidate = null;
let weeklyRecentCustomRequirements = [];
let progressSelectedRequirementType = null;
let progressDayParticipantId = null;
let progressSelectedDay = null;
const PROGRESS_RUNNER_ASSETS_BY_ID = Object.freeze({
    "4a1a21a1-0000-4000-8000-000000000001": "assets/progress-runners/nafisa-runner-sheet.png",
    "4a1a21a1-0000-4000-8000-000000000002": "assets/progress-runners/mahfuzur-runner-sheet.png"
});
const PROGRESS_RACE_STATE_PREFIX = "gymPactProgressRace:";
const progressRunnerSprites = new Map();
const progressRunnerLoads = new Map();
const progressRunnerAnimationFrames = new Set();
const currentChallengeContainer =
    document.getElementById("current-challenge");
const pactProgressPage = document.getElementById("pact-progress-page");
const homeMonthPactDetail = document.getElementById("home-month-pact-detail");
const dashboardContent = document.getElementById("dashboard-content");
let pactProgressDetailsOpen = false;
let pactProgressHomeScrollTop = 0;
let pactStepBreakdown = null;
let pactStepBreakdownPactId = null;
let pactStepBreakdownRequest = null;
let dailyStepsLoadVersion = 0;
let homeTodayStepData = null;
let homeTodayPopup = null;
let homeTodayDismissTimer = null;
const homeTodaySection = document.getElementById("home-today-section");
const homeTodayList = document.getElementById("home-today-list");
const homeTodayCount = document.getElementById("home-today-count");
let homeMonthPactDetailOpen = false;
let homeMonthPactHomeScrollTop = 0;
let homeMonthPactDetailParticipantId = null;
const workoutCount =
    document.getElementById("workout-count");
const streakCount =
    document.getElementById("streak-count");
const dashboardRefreshButton =
    document.getElementById("dashboard-refresh");
const dashboardRefreshFeedback =
    document.getElementById("dashboard-refresh-feedback");
const dashboardTabs = document.querySelectorAll(".dashboard-tab");
const dashboardTabContent = document.querySelectorAll("[data-dashboard-tab-content]");
const quickActionToggle = document.getElementById("quick-action-toggle");
const quickActionMenu = document.getElementById("quick-action-menu");
const quickActionBackdrop = document.getElementById("quick-action-backdrop");
const quickExerciseModal = document.getElementById("quick-exercise-modal");
const quickExerciseTitle = document.getElementById("quick-exercise-title");
const quickExerciseOptions = document.getElementById("quick-exercise-options");
const cancelQuickExerciseButton = document.getElementById("cancel-quick-exercise");
const activityWorkoutsContainer = document.getElementById("activity-workouts");
const progressRaceContainer = document.getElementById("progress-race");
const activityPhotoDialog = document.getElementById("activity-photo-dialog");
const activityPhotoFull = document.getElementById("activity-photo-full");
const closeActivityPhotoButton = document.getElementById("close-activity-photo");
const editWorkoutModal = document.getElementById("edit-workout-modal");
const editWorkoutDateTime = document.getElementById("edit-workout-date-time");
const editWorkoutMuscles = document.getElementById("edit-workout-muscles");
const editWorkoutMeasurements = document.getElementById("edit-workout-measurements");
const editWorkoutNotes = document.getElementById("edit-workout-notes");
const editWorkoutError = document.getElementById("edit-workout-error");
const cancelEditWorkoutButton = document.getElementById("cancel-edit-workout");
const saveEditWorkoutButton = document.getElementById("save-edit-workout");
const profileMenuButton = document.getElementById("profile-menu-button");
const profileMenuInitials = document.getElementById("profile-menu-initials");
const profileMenuImage = document.getElementById("profile-menu-image");
const profileActionsMenu = document.getElementById("profile-actions-menu");
const openProfilePageButton = document.getElementById("open-profile-page");
const openProfileHistoryButton = document.getElementById("open-profile-history");
const profilePage = document.getElementById("profile-page");
const closeProfilePageButton = document.getElementById("close-profile-page");
const profilePageName = document.getElementById("profile-page-name");
const profilePageInitials = document.getElementById("profile-page-initials");
const profilePageImage = document.getElementById("profile-page-image");
const openProfilePhotoButton = document.getElementById("open-profile-photo");
const profilePhotoModal = document.getElementById("profile-photo-modal");
const profilePhotoInput = document.getElementById("profile-photo-input");
const profilePhotoError = document.getElementById("profile-photo-error");
const cancelProfilePhotoButton = document.getElementById("cancel-profile-photo");
const removeProfilePhotoButton = document.getElementById("remove-profile-photo");
const saveProfilePhotoButton = document.getElementById("save-profile-photo");
const ACTIVITY_MUSCLES = ["Abs", "Back", "Biceps", "Boxing", "Cardio", "Chest", "HIIT", "Legs", "Pullups", "Pushups", "Shoulders", "Triceps"];
const ACTIVITY_PAGE_SIZE = 10;
let activityWorkouts = [];
let activityWorkoutsLoaded = false;
let activityWorkoutsLoading = false;
let activityHasMore = true;
let activityNextCursor = null;
let activityLoadError = false;
let activityLoadObserver = null;
let editingWorkout = null;
let profilePhotoUrl = null;
let profileDisplayName = currentUser;
let monthlyCompletionBrandAssetsPromise = null;
let activeDashboardTab = "overview";
let dashboardRefreshInFlight = null;
let lastDashboardRefreshAt = 0;
const monthPactContent = document.getElementById("month-pact-content");
const pactMonthPactContent = document.getElementById("pact-month-pact-content");
const homeMonthPactContent = document.getElementById("home-month-pact");
let monthlyPact = null;
let monthlyCandidate = null;
let monthlyCheckinDate = null;
let monthlySelectedDate = null;
let monthlySelectedPactId = null;
let monthlyCheckinPopover = null;
let monthlyCheckinPopoverDismiss = null;
let monthlyProgressCommitmentId = null;
const exerciseTrackersContainer = document.getElementById("exercise-trackers");
const removeExerciseTrackerModal = document.getElementById("remove-exercise-tracker-modal");
const removeExerciseTrackerCopy = document.getElementById("remove-exercise-tracker-copy");
const keepExerciseTrackerButton = document.getElementById("keep-exercise-tracker");
const confirmRemoveExerciseTrackerButton = document.getElementById("confirm-remove-exercise-tracker");
const TRACKED_EXERCISES = ["Pushups", "Pullups"];
const EXERCISE_ICONS = {
    Pushups: "assets/gp-images/pushup.png",
    Pullups: "assets/gp-images/Pullup.png",
    Steps: "assets/gp-images/steps.png"
};
let exerciseTrackers = [];
let activeStepPact = null;
let exerciseTrackersLoaded = false;
let pendingExerciseTrackerRemoval = null;


const GYMPACT_TIME_ZONE = "America/New_York";


function getCalendarDayInGymPactTimeZone(value = new Date()) {

    const date = value instanceof Date ? value : new Date(value);
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: GYMPACT_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));

    return `${values.year}-${values.month}-${values.day}`;

}


function addCalendarDays(date, days) {

    const value = new Date(`${date}T00:00:00.000Z`);

    value.setUTCDate(value.getUTCDate() + days);

    return value.toISOString().slice(0, 10);

}


async function loadDashboardMetrics({ preserveOnError = false } = {}) {

    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");

    if (!sessionToken || !athleteId) {

        return;

    }

    try {

        const { data, error } = await GymPactSupabase.getClient().functions.invoke(
            "get-dashboard-summary",
            { body: { sessionToken, dataEnvironment: "production" } }
        );

        if (error || !Number.isFinite(Number(data?.workoutCount)) || !Number.isFinite(Number(data?.pactStreak))) {

            throw error || new Error("Dashboard summary was unavailable.");

        }

        workoutCount.textContent = Number(data.workoutCount).toLocaleString();
        streakCount.textContent = Number(data.pactStreak).toLocaleString();
        updateWeeklyFulfilledStreak();

    } catch (error) {

        // The compact endpoint is the normal fast path. Retain the existing
        // authoritative history path as a resilience fallback so statistics
        // never disappear if that endpoint is temporarily unavailable.
        try {

            const supabase = GymPactSupabase.getClient();
            const [workoutResponse, weeklyHistoryResponse, monthlyHistoryResponse] = await Promise.all([
                supabase.functions.invoke("list-workouts", { body: { sessionToken, dataEnvironment: "production" } }),
                supabase.functions.invoke("list-completed-pacts", { body: { sessionToken, dataEnvironment: "production" } }),
                supabase.functions.invoke("monthly-pacts", { body: { action: "list", sessionToken, dataEnvironment: "production" } })
            ]);
            if (workoutResponse.error || !Array.isArray(workoutResponse.data?.workouts)) throw workoutResponse.error || new Error("Workout data was unavailable.");
            if (weeklyHistoryResponse.error || !Array.isArray(weeklyHistoryResponse.data?.pacts)) throw weeklyHistoryResponse.error || new Error("Weekly Pact history was unavailable.");
            if (monthlyHistoryResponse.error || !Array.isArray(monthlyHistoryResponse.data?.pacts)) throw monthlyHistoryResponse.error || new Error("Month Pact history was unavailable.");

            const outcomes = [
                ...weeklyHistoryResponse.data.pacts.map(pact => ({ completedAt: pact.completedAt, successful: pact.result === "both_completed" || (pact.result === "winner" && pact.winnerId === athleteId) })),
                ...monthlyHistoryResponse.data.pacts.map(pact => {
                    const commitment = (pact.commitments || []).find(item => item.userId === athleteId);
                    return { completedAt: pact.finalizedAt || `${pact.monthEnd}T23:59:59-05:00`, successful: Boolean(commitment?.completedByDeadline) };
                })
            ].filter(outcome => outcome.completedAt).sort((left, right) => new Date(right.completedAt) - new Date(left.completedAt));
            let streak = 0;
            for (const outcome of outcomes) { if (!outcome.successful) break; streak += 1; }
            workoutCount.textContent = workoutResponse.data.workouts.filter(workout => workout.user_id === athleteId).length.toLocaleString();
            streakCount.textContent = streak.toLocaleString();
            updateWeeklyFulfilledStreak();
            console.warn("Dashboard summary failed; used the temporary history fallback.", error);
            return;

        } catch (fallbackError) {

            console.error("Unable to load dashboard workout metrics.", fallbackError);
            streakCount.textContent = "Unavailable";

            if (preserveOnError) {

                throw fallbackError;

            }

        }

    }

}


function getExerciseTracker(exerciseName) {

    return exerciseTrackers.find(tracker => {

        return tracker.exerciseName === exerciseName;

    }) || null;

}


function createExerciseIcon(exerciseName) {

    const image = document.createElement("img");

    image.src = EXERCISE_ICONS[exerciseName];
    image.alt = "";

    return image;

}

function closeExerciseTrackerMenus() {

    document.querySelectorAll(".exercise-tracker-menu").forEach(menu => {

        menu.hidden = true;
        menu.closest(".exercise-tracker-overflow")
            ?.querySelector(".exercise-tracker-overflow-button")
            ?.setAttribute("aria-expanded", "false");

    });

}

function getTrackerOrderStorageKey() {

    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");

    return athleteId ? `gymPactTrackerOrder:production:${athleteId}` : null;

}

function getSavedTrackerOrder() {

    const key = getTrackerOrderStorageKey();

    if (!key) return [];

    try {

        const order = JSON.parse(localStorage.getItem(key) || "[]");

        return Array.isArray(order) ? order.filter(name => typeof name === "string") : [];

    } catch {

        return [];

    }

}

function sortExerciseTrackers(trackers) {

    const order = getSavedTrackerOrder();

    return [...trackers].sort((first, second) => {

        const firstPosition = order.indexOf(first.exerciseName);
        const secondPosition = order.indexOf(second.exerciseName);
        const normalizedFirst = firstPosition === -1 ? order.length : firstPosition;
        const normalizedSecond = secondPosition === -1 ? order.length : secondPosition;

        if (normalizedFirst !== normalizedSecond) return normalizedFirst - normalizedSecond;
        return first.exerciseName.localeCompare(second.exerciseName);

    });

}

function saveTrackerOrder(trackers = exerciseTrackers) {

    const key = getTrackerOrderStorageKey();

    if (!key) return;

    localStorage.setItem(key, JSON.stringify(trackers.map(tracker => tracker.exerciseName)));

}

function moveExerciseTracker(exerciseName, direction) {

    const index = exerciseTrackers.findIndex(tracker => tracker.exerciseName === exerciseName);
    const nextIndex = index + direction;

    if (index < 0 || nextIndex < 0 || nextIndex >= exerciseTrackers.length) return;

    [exerciseTrackers[index], exerciseTrackers[nextIndex]] = [exerciseTrackers[nextIndex], exerciseTrackers[index]];
    saveTrackerOrder();
    renderExerciseTrackers();

}


function renderExerciseTrackers() {

    const exerciseTrackingSection = exerciseTrackersContainer.closest(
        ".exercise-tracking-section"
    );

    exerciseTrackersContainer.innerHTML = "";

    if (exerciseTrackers.length === 0) {

        exerciseTrackingSection.hidden = activeDashboardTab !== "track";

        const emptyState = document.createElement("div");
        const message = document.createElement("p");
        const choices = document.createElement("div");

        emptyState.className = "exercise-tracker-empty";
        message.textContent = "Choose a tracker to get started.";
        choices.className = "exercise-tracker-setup-options";

        ["Pullups", "Pushups"].forEach(exerciseName => {

            const choice = document.createElement("button");
            const identity = document.createElement("span");
            const copy = document.createElement("span");
            const label = document.createElement("strong");
            const detail = document.createElement("small");

            choice.type = "button";
            choice.className = "exercise-tracker-setup-option";
            identity.className = "exercise-tracker-setup-identity";
            copy.className = "exercise-tracker-setup-copy";
            label.textContent = `Add ${exerciseName} tracker`;
            detail.textContent = "Set a target to begin";
            identity.append(createExerciseIcon(exerciseName), copy);
            copy.append(label, detail);
            choice.append(identity);
            choice.addEventListener("click", () => openExerciseTargetModal(exerciseName));
            choices.appendChild(choice);

        });

        emptyState.append(message, choices);
        exerciseTrackersContainer.appendChild(emptyState);

        return;

    }

    exerciseTrackingSection.hidden = activeDashboardTab !== "track";

    exerciseTrackers.forEach((tracker, trackerIndex) => {

        const target = tracker.targetReps;
        const total = tracker.totalReps;
        const progress = Math.min((total / target) * 100, 100);

        const card = document.createElement("article");
        const header = document.createElement("div");
        const title = document.createElement("div");
        const heading = document.createElement("h4");
        const score = document.createElement("p");
        const bar = document.createElement("div");
        const fill = document.createElement("div");
        const marker = document.createElement("span");
        const actions = document.createElement("div");
        const overflow = document.createElement("div");
        const overflowButton = document.createElement("button");
        const overflowMenu = document.createElement("div");

        card.classList.add("exercise-tracker-card");
        if (tracker.status === "completed") {

            card.classList.add("is-completed");

        }

        header.classList.add("exercise-tracker-header");
        title.classList.add("exercise-tracker-title");
        heading.textContent = tracker.exerciseName;
        score.textContent = `${tracker.totalReps} / ${tracker.targetReps} reps · ${tracker.totalSets} ${tracker.totalSets === 1 ? "set" : "sets"}`;
        title.append(heading, score);
        header.appendChild(title);

        if (tracker.status === "completed") {

            const completed = document.createElement("span");

            completed.classList.add("exercise-tracker-complete");
            completed.textContent = "Complete";
            header.appendChild(completed);

        }

        overflow.classList.add("exercise-tracker-overflow");
        overflowButton.type = "button";
        overflowButton.classList.add("exercise-tracker-overflow-button");
        overflowButton.textContent = "•••";
        overflowButton.setAttribute("aria-label", `${tracker.exerciseName} tracker options`);
        overflowButton.setAttribute("aria-expanded", "false");
        overflowButton.addEventListener("click", () => {

            const isOpen = !overflowMenu.hidden;

            closeExerciseTrackerMenus();
            overflowMenu.hidden = isOpen;
            overflowButton.setAttribute("aria-expanded", String(!isOpen));

        });

        overflowMenu.classList.add("exercise-tracker-menu");
        overflowMenu.hidden = true;

        const changeTarget = document.createElement("button");
        const reset = document.createElement("button");
        const moveUp = document.createElement("button");
        const moveDown = document.createElement("button");
        const remove = document.createElement("button");

        changeTarget.type = "button";
        changeTarget.textContent = "Change target";
        changeTarget.addEventListener("click", () => {

            closeExerciseTrackerMenus();
            openExerciseTargetModal(tracker.exerciseName, target, false);

        });

        reset.type = "button";
        reset.textContent = "Reset";
        reset.addEventListener("click", () => {

            closeExerciseTrackerMenus();
            resetExerciseTracker(tracker);

        });

        moveUp.type = "button";
        moveUp.textContent = "Move up";
        moveUp.disabled = trackerIndex === 0;
        moveUp.addEventListener("click", () => {

            closeExerciseTrackerMenus();
            moveExerciseTracker(tracker.exerciseName, -1);

        });

        moveDown.type = "button";
        moveDown.textContent = "Move down";
        moveDown.disabled = trackerIndex === exerciseTrackers.length - 1;
        moveDown.addEventListener("click", () => {

            closeExerciseTrackerMenus();
            moveExerciseTracker(tracker.exerciseName, 1);

        });

        remove.type = "button";
        remove.classList.add("is-destructive");
        remove.textContent = "Remove tracker";
        remove.addEventListener("click", () => {

            closeExerciseTrackerMenus();
            openRemoveExerciseTrackerModal(tracker);

        });

        overflowMenu.append(changeTarget, reset);
        overflowMenu.append(moveUp, moveDown);
        overflowMenu.append(remove);
        overflow.append(overflowButton, overflowMenu);
        header.appendChild(overflow);

        bar.classList.add("exercise-progress-bar");
        bar.style.setProperty("--progress", `${progress}%`);
        fill.classList.add("exercise-progress-fill");
        marker.classList.add("exercise-progress-marker");
        marker.appendChild(createExerciseIcon(tracker.exerciseName));
        bar.append(fill, marker);

        actions.classList.add("exercise-tracker-actions");

        if (tracker.status === "active") {

            const logSet = document.createElement("button");

            logSet.type = "button";
            logSet.textContent = "+ Log Set";
            logSet.addEventListener("click", () => {

                openExerciseSetModal(tracker.exerciseName);

            });
            actions.appendChild(logSet);

        } else {

            const logWorkout = document.createElement("button");

            logWorkout.type = "button";
            logWorkout.textContent = "Log Workout";
            logWorkout.addEventListener("click", () => {

                openCompletedExerciseWorkout(tracker.exerciseName);

            });
            actions.appendChild(logWorkout);

        }

        card.append(header, bar);
        if (actions.childElementCount) card.appendChild(actions);
        exerciseTrackersContainer.appendChild(card);

    });

}

document.addEventListener("click", event => {

    if (!event.target.closest(".exercise-tracker-overflow")) {

        closeExerciseTrackerMenus();

    }

});

document.addEventListener("keydown", event => {

    if (event.key === "Escape") closeExerciseTrackerMenus();

});


function closeRemoveExerciseTrackerModal() {

    pendingExerciseTrackerRemoval = null;
    removeExerciseTrackerModal.style.display = "none";

}


function openRemoveExerciseTrackerModal(tracker) {

    pendingExerciseTrackerRemoval = tracker;
    removeExerciseTrackerCopy.textContent = `Remove your ${tracker.exerciseName} target and ${tracker.totalSets} logged ${tracker.totalSets === 1 ? "set" : "sets"}? You can start a new target later from Add Workout.`;
    removeExerciseTrackerModal.style.display = "flex";

}


async function removeExerciseTracker() {

    const tracker = pendingExerciseTrackerRemoval;
    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");

    if (!tracker || !sessionToken || !athleteId) {

        return;

    }

    confirmRemoveExerciseTrackerButton.disabled = true;

    try {

        const supabase = GymPactSupabase.getClient();
        const { data, error } = await supabase.functions.invoke(
            "remove-exercise-goal",
            { body: { sessionToken, userId: athleteId, exerciseName: tracker.exerciseName } }
        );

        if (error || !data?.removed) {

            throw error || new Error("Exercise tracker was not removed.");

        }

        exerciseTrackers = exerciseTrackers.filter(item => item.id !== tracker.id);
        renderExerciseTrackers();
        closeRemoveExerciseTrackerModal();

    } catch (error) {

        console.error("Unable to remove exercise tracker.", error);
        removeExerciseTrackerCopy.textContent = "We couldn't remove that tracker. Please try again.";

    } finally {

        confirmRemoveExerciseTrackerButton.disabled = false;

    }

}


async function loadExerciseTrackers({ preserveOnError = false } = {}) {

    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");

    if (!sessionToken || !athleteId) {

        exerciseTrackers = [];
        exerciseTrackersLoaded = true;
        renderExerciseTrackers();

        return;

    }

    try {

        const supabase = GymPactSupabase.getClient();
        const { data, error } = await supabase.functions.invoke(
            "get-exercise-progress",
            { body: { sessionToken, userId: athleteId } }
        );

        if (error || !Array.isArray(data?.trackers)) {

            throw error || new Error("Exercise progress was unavailable.");

        }

        activeStepPact = data.stepPact || null;
        // Daily Steps belong to the Pact's authoritative totals, not the
        // retired tracker card.
        exerciseTrackers = sortExerciseTrackers(data.trackers.filter(tracker => tracker.exerciseName !== "Steps"));
        exerciseTrackersLoaded = true;
        renderExerciseTrackers();

    } catch (error) {

        console.error("Unable to load exercise progress.", error);

        if (preserveOnError) {

            throw error;

        }

    }

}


function showPactCelebration(messageText = "🎉 Goal reached!") {

    const celebration = document.createElement("div");
    const message = document.createElement("div");
    const colors = ["#22C55E", "#FCD34D", "#60A5FA", "#F472B6"];

    celebration.classList.add("pact-celebration");
    message.classList.add("pact-celebration-message");
    message.textContent = messageText;
    celebration.appendChild(message);

    for (let index = 0; index < 30; index += 1) {

        const piece = document.createElement("span");

        piece.classList.add("confetti-piece");
        piece.style.left = `${(index / 29) * 100}%`;
        piece.style.backgroundColor = colors[index % colors.length];
        piece.style.animationDelay = `${(index % 6) * 0.08}s`;
        celebration.appendChild(piece);

    }

    document.body.appendChild(celebration);

    window.setTimeout(() => {

        celebration.remove();

    }, 3500);

}


function celebratePactCompletion(challenge) {

    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");
    const athleteProgress = challenge.progress?.find(participant => {

        return participant.userId === athleteId;

    });

    if (!athleteId || !athleteProgress || athleteProgress.isComplete !== true) {

        return;

    }

    showPactCompletionCelebration(challenge.id, athleteId);

}


function showPactCompletionCelebration(pactId, athleteId = sessionStorage.getItem("gymPactSelectedAthleteId")) {

    if (!pactId || !athleteId) return;

    const celebrationKey =
        `gymPactCelebration:${pactId}:${athleteId}`;

    if (localStorage.getItem(celebrationKey)) {

        return;

    }

    localStorage.setItem(celebrationKey, "shown");
    showPactCelebration();

}


function formatChallengeDate(date) {

    if (!date) {

        return "Not set";

    }

    return new Date(`${date}T00:00:00`).toLocaleDateString();

}

function formatShortPactDate(date) {

    return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric"
    });

}

function getNextWeekPactRange() {

    const today = currentMonthDate();
    const start = new Date(Date.UTC(today.year, Number(today.month) - 1, today.day, 12));
    const end = new Date(start);

    end.setUTCDate(end.getUTCDate() + 7);

    return `${formatShortPactDate(start.toISOString().slice(0, 10))} → ${formatShortPactDate(end.toISOString().slice(0, 10))}`;

}

function weeklyRenewalDismissalKey(pactId) {
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");
    return athleteId && pactId ? `gymPactWeeklyRenewalDeferred:production:${athleteId}:${pactId}` : null;
}

function createRenewalIcon(path, className = "") {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("fill", "none");
    icon.setAttribute("stroke", "currentColor");
    icon.setAttribute("stroke-width", "2");
    icon.setAttribute("stroke-linecap", "round");
    icon.setAttribute("stroke-linejoin", "round");
    icon.setAttribute("aria-hidden", "true");
    if (className) icon.classList.add(className);
    path.forEach(attributes => {
        const element = document.createElementNS("http://www.w3.org/2000/svg", attributes.tag || "path");
        Object.entries(attributes).forEach(([name, value]) => {
            if (name !== "tag") element.setAttribute(name, value);
        });
        icon.appendChild(element);
    });
    return icon;
}

function getRenewalParticipants(candidate) {
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");
    return [...(candidate?.results || [])].sort((left, right) => {
        if (left.userId === athleteId) return -1;
        if (right.userId === athleteId) return 1;
        return String(left.displayName || "").localeCompare(String(right.displayName || ""));
    });
}

function updateWeeklyFulfilledStreak() {
    const value = streakCount?.textContent?.trim();
    document.querySelectorAll("[data-weekly-fulfilled-streak]").forEach(element => {
        element.textContent = /^\d+$/.test(value || "") ? value : "0";
    });
}

function formatRenewalRequirementResult(requirement) {
    const completed = Number(requirement?.completed || 0).toLocaleString();
    const target = Number(requirement?.targetAmount || 0).toLocaleString();
    return `${completed}/${target}`;
}

function appendWeeklyFulfilledCard(container, candidate, dismissalKey) {
    const participants = getRenewalParticipants(candidate);
    const panel = document.createElement("section");
    panel.className = "weekly-fulfilled-card";
    panel.setAttribute("aria-label", "Weekly pact fulfilled");

    const streak = document.createElement("span");
    streak.className = "weekly-fulfilled-streak";
    streak.setAttribute("aria-label", "Pact streak");
    const flame = document.createElement("img");
    flame.src = "assets/gp-images/flame.svg";
    flame.alt = "";
    flame.setAttribute("aria-hidden", "true");
    const streakValue = document.createElement("span");
    streakValue.dataset.weeklyFulfilledStreak = "";
    const currentStreak = streakCount?.textContent?.trim();
    streakValue.textContent = /^\d+$/.test(currentStreak || "") ? currentStreak : "0";
    streak.append(flame, streakValue);
    panel.appendChild(streak);

    const eyebrow = document.createElement("p");
    eyebrow.className = "weekly-fulfilled-eyebrow";
    eyebrow.textContent = "Weekly pact";
    const trophy = document.createElement("div");
    trophy.className = "weekly-fulfilled-trophy";
    const trophyImage = document.createElement("img");
    trophyImage.src = "assets/gp-images/pact-fulfilled-trophy.png";
    trophyImage.alt = "Trophy surrounded by a blue and yellow ring";
    trophy.appendChild(trophyImage);
    const title = document.createElement("h4");
    title.textContent = "Pact fulfilled";
    const dates = document.createElement("p");
    dates.className = "weekly-fulfilled-dates";
    dates.textContent = `${formatShortPactDate(candidate.startDate)} – ${formatShortPactDate(candidate.endDate)}`;

    const team = document.createElement("div");
    team.className = "weekly-fulfilled-team";
    const avatars = document.createElement("div");
    avatars.className = "weekly-fulfilled-avatars";
    participants.slice(0, 2).forEach((participant, index) => {
        const avatar = document.createElement("span");
        avatar.className = `weekly-fulfilled-avatar weekly-fulfilled-avatar-${index + 1}`;
        avatar.textContent = String(participant.displayName || "?").trim().charAt(0).toUpperCase() || "?";
        avatar.setAttribute("aria-label", participant.displayName || "Participant");
        avatars.appendChild(avatar);
    });
    const teamText = document.createElement("div");
    teamText.className = "weekly-fulfilled-team-text";
    const names = document.createElement("div");
    names.className = "weekly-fulfilled-names";
    names.textContent = participants.map(participant => participant.displayName || "Participant").join(" + ");
    const toggle = document.createElement("button");
    const requirementsId = `weekly-fulfilled-requirements-${candidate.id}`;
    toggle.type = "button";
    toggle.className = "weekly-fulfilled-toggle";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", requirementsId);
    toggle.append("All requirements met", createRenewalIcon([{ d: "m6 9 6 6 6-6" }]));
    teamText.append(names, toggle);
    const check = document.createElement("span");
    check.className = "weekly-fulfilled-check";
    check.setAttribute("aria-label", "All requirements met");
    check.appendChild(createRenewalIcon([{ d: "m5 12 4 4L19 6" }]));
    team.append(avatars, teamText, check);

    const requirementsForDisplay = participants[0]?.requirements || [];
    const requirements = document.createElement("div");
    requirements.className = "weekly-fulfilled-requirements";
    requirements.id = requirementsId;
    requirements.hidden = true;
    const requirementHead = document.createElement("div");
    requirementHead.className = "weekly-fulfilled-requirement-head";
    ["Requirements", ...participants.slice(0, 2).map(participant => participant.displayName || "Participant")].forEach(text => {
        const cell = document.createElement("span");
        cell.textContent = text;
        requirementHead.appendChild(cell);
    });
    requirements.appendChild(requirementHead);
    requirementsForDisplay.forEach(requirementDefinition => {
        const row = document.createElement("div");
        row.className = "weekly-fulfilled-requirement-row";
        const label = document.createElement("span");
        label.textContent = getRequirementLabel(requirementDefinition);
        row.appendChild(label);
        participants.slice(0, 2).forEach(participant => {
            const value = document.createElement("span");
            value.textContent = formatRenewalRequirementResult((participant.requirements || []).find(requirement => (requirement.progressKey || requirement.type) === (requirementDefinition.progressKey || requirementDefinition.type)));
            row.appendChild(value);
        });
        requirements.appendChild(row);
    });
    toggle.addEventListener("click", () => {
        const expanded = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!expanded));
        requirements.hidden = expanded;
    });

    const plan = document.createElement("button");
    plan.type = "button";
    plan.className = "weekly-fulfilled-plan";
    plan.append("Plan next week", createRenewalIcon([{ d: "M5 12h14" }, { d: "m13 6 6 6-6 6" }]));
    plan.addEventListener("click", () => openWeeklyPactWizard({ renewal: true }));
    const later = document.createElement("button");
    later.type = "button";
    later.className = "weekly-fulfilled-later";
    later.textContent = "Not now";
    later.addEventListener("click", () => {
        localStorage.setItem(dismissalKey, "1");
        renderCurrentChallenge(null);
    });

    panel.append(eyebrow, trophy, title, dates, team, requirements, plan, later);
    container.appendChild(panel);
}

async function openWeeklyPactWizard({ renewal = false } = {}) {
    if (!window.GymPactWeeklyWizard) {
        window.location.href = `create-pact.html?returnTab=${encodeURIComponent(activeDashboardTab)}`;
        return;
    }
    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");
    const candidate = weeklyPactCandidate;
    if (!sessionToken || !athleteId || !candidate) {
        setDashboardRefreshFeedback("Weekly Pact details are still loading. Please try again.");
        return;
    }
    const prior = renewal ? weeklyRenewalCandidate : null;
    window.GymPactWeeklyWizard.open({
        mode: renewal ? "renewal" : "new",
        partnerName: prior?.partnerName || candidate.partnerName,
        startDate: candidate.startDate,
        endDate: candidate.endDate,
        initialRequirements: prior?.requirements || [],
        previousRequirements: weeklyRenewalCandidate?.requirements || [],
        previousResults: weeklyRenewalCandidate?.results || [],
        viewerId: athleteId,
        recentCustomRequirements: weeklyRecentCustomRequirements,
        onSubmit: async values => {
            const { data, error } = await GymPactSupabase.getClient().functions.invoke("create-pact", {
                body: { sessionToken, createdBy: athleteId, timeframe: "week", dataEnvironment: "production", ...values }
            });
            if (error || data?.error) throw new Error(data?.error || "We couldn’t send that weekly Pact.");
            await loadCurrentChallenge();
            showDashboardTab("overview");
        }
    });
}

function appendWeeklyRenewalPrompt(container) {
    const candidate = weeklyRenewalCandidate;
    const dismissalKey = candidate ? weeklyRenewalDismissalKey(candidate.id) : null;
    if (!candidate || !dismissalKey || sessionStorage.getItem(dismissalKey)) return;
    if (candidate.result === "both_completed") {
        appendWeeklyFulfilledCard(container, candidate, dismissalKey);
        return;
    }
    const panel = document.createElement("section"); panel.className = "weekly-renewal-card";
    const title = document.createElement("h4"); title.textContent = "Weekly pact ended";
    const dates = document.createElement("p"); dates.className = "weekly-renewal-dates"; dates.textContent = `${formatShortPactDate(candidate.startDate)} – ${formatShortPactDate(candidate.endDate)}`;
    const results = document.createElement("div"); results.className = "weekly-renewal-results";
    (candidate.results || []).forEach(person => {
        const line = document.createElement("p"); const name = document.createElement("strong"); name.textContent = person.userId === sessionStorage.getItem("gymPactSelectedAthleteId") ? "You" : person.displayName;
        const details = document.createElement("span"); details.textContent = (person.requirements || []).map(requirement => `${getRequirementLabel(requirement)} ${Number(requirement.completed || 0).toLocaleString()}/${Number(requirement.targetAmount || 0).toLocaleString()}${requirement.unit ? ` ${requirement.unit}` : ""}`).join(" · ");
        line.append(name, details); results.append(line);
    });
    const actions = document.createElement("div"); actions.className = "weekly-renewal-actions";
    const plan = document.createElement("button"); plan.type = "button"; plan.textContent = "Plan next week"; plan.addEventListener("click", () => openWeeklyPactWizard({ renewal: true }));
    const later = document.createElement("button"); later.type = "button"; later.className = "weekly-renewal-later"; later.textContent = "Not now"; later.addEventListener("click", () => {
        sessionStorage.setItem(dismissalKey, "1");
        // Once dismissed, restore the ordinary new-pact shortcut rather than
        // leaving its former outer wrapper behind.
        renderCurrentChallenge(null);
    });
    actions.append(plan, later); panel.append(title, dates, results, actions); container.append(panel);
}

function createHomeEmptyPactCard({ title, date, onClick }) {
    const card = document.createElement("button");
    const border = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    const copy = document.createElement("span");
    const heading = document.createElement("strong");
    const dateLine = document.createElement("span");
    const status = document.createElement("span");
    const plus = document.createElement("span");

    card.type = "button";
    card.className = "home-empty-pact-card";
    card.setAttribute("aria-label", `Create ${title.toLowerCase()} for ${date}. No pact set yet.`);
    border.classList.add("home-empty-pact-border");
    border.setAttribute("aria-hidden", "true");
    rect.setAttribute("x", "1");
    rect.setAttribute("y", "1");
    rect.setAttribute("width", "calc(100% - 2px)");
    rect.setAttribute("height", "calc(100% - 2px)");
    rect.setAttribute("rx", "18");
    border.appendChild(rect);
    copy.className = "home-empty-pact-copy";
    heading.textContent = title;
    dateLine.className = "home-empty-pact-date";
    dateLine.textContent = date;
    status.className = "home-empty-pact-status";
    status.textContent = "No pact set yet";
    plus.className = "home-empty-pact-plus";
    plus.setAttribute("aria-hidden", "true");
    plus.innerHTML = '<span class="home-empty-pact-plus-mark"></span>';
    copy.append(heading, dateLine, status);
    card.append(border, copy, plus);
    card.addEventListener("click", onClick);
    return card;
}

function renderNextWeekPactCard() {

    const renewalDismissalKey = weeklyRenewalCandidate
        ? weeklyRenewalDismissalKey(weeklyRenewalCandidate.id)
        : null;

    // An available renewal has its own complete card. It deliberately does
    // not share the ordinary empty-week wrapper, which otherwise repeats the
    // next-week date and creation action around the result summary.
    if (weeklyRenewalCandidate && renewalDismissalKey && !sessionStorage.getItem(renewalDismissalKey)) {
        currentChallengeContainer.classList.add("home-weekly-renewal-host");
        appendWeeklyRenewalPrompt(currentChallengeContainer);
        return;
    }

    currentChallengeContainer.classList.add("home-empty-pact-host");
    currentChallengeContainer.appendChild(createHomeEmptyPactCard({
        title: "Weekly pact",
        date: getNextWeekPactRange(),
        onClick: startWeeklyPact
    }));

}

function getChallengeStatusText(status, challenge) {

    if (status === "pending") {

        const selectedAthleteId = sessionStorage.getItem(
            "gymPactSelectedAthleteId"
        );

        if (challenge.createdBy !== selectedAthleteId) {

            return "This Pact is waiting for your response.";

        }

        const otherAthlete = challenge.participantDetails?.find(participant => {

            return participant.userId !== selectedAthleteId;

        });

        return `Waiting for ${otherAthlete?.displayName || "your partner"} to accept.`;

    }

    const statusText = {
        active: "Pact in progress.",
        completed: "Pact completed.",
        expired: "Pact expired."
    };

    return statusText[status] || "Pact status unavailable.";

}


function isChallengeCreator(challenge) {

    return challenge.createdBy === sessionStorage.getItem(
        "gymPactSelectedAthleteId"
    );

}


async function respondToPendingChallenge(action, actionButtons) {

    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");

    if (!sessionToken || !athleteId || !currentChallenge || actionButtons.querySelector("button:disabled")) {

        return;

    }

    const initialsInput = actionButtons.querySelector("[data-pending-pact-initials]");
    const initials = initialsInput?.value.trim().toUpperCase() || "";
    const signatureError = actionButtons.querySelector("[data-pending-pact-signature-error]");

    if (action === "accept-pact" && !initials) {
        if (signatureError) signatureError.textContent = "Add your initials to sign and accept.";
        initialsInput?.focus();
        return;
    }

    if (signatureError) signatureError.textContent = "";
    const buttons = actionButtons.querySelectorAll("button");

    buttons.forEach(button => {

        button.disabled = true;

    });

    try {

        const supabase = GymPactSupabase.getClient();
        const { error } = await supabase.functions.invoke(
            action,
            {
                body: {
                    sessionToken,
                    pactId: currentChallenge.id,
                    athleteId,
                    initials
                }
            }
        );

        if (error) {

            throw error;

        }

        await loadCurrentChallenge();

    } catch (error) {

        console.error("Unable to respond to Pact.", error);
        alert("We couldn't update that Pact. Please try again.");

        buttons.forEach(button => {

            button.disabled = false;

        });

    }

}


function appendPendingChallengeActions(container) {

    const actionButtons = document.createElement("div");
    const acceptButton = document.createElement("button");
    const declineButton = document.createElement("button");
    const partner = currentChallenge?.participantDetails?.find(participant => participant.userId === currentChallenge.createdBy);
    const signature = document.createElement("p");
    const initialsLabel = document.createElement("label");
    const initialsInput = document.createElement("input");
    const signatureError = document.createElement("p");

    actionButtons.classList.add("challenge-actions");
    actionButtons.classList.add("challenge-actions--signed");
    signature.className = "pending-pact-signature";
    signature.textContent = currentChallenge?.creatorInitials
        ? `${partner?.displayName || "Your partner"} signed · ${currentChallenge.creatorInitials}`
        : `${partner?.displayName || "Your partner"} signed`;
    initialsLabel.className = "pending-pact-initials";
    initialsLabel.textContent = "Your initials";
    initialsInput.type = "text";
    initialsInput.maxLength = 6;
    initialsInput.placeholder = "Initials";
    initialsInput.autocapitalize = "characters";
    initialsInput.autocomplete = "off";
    initialsInput.spellcheck = false;
    initialsInput.dataset.pendingPactInitials = "";
    initialsInput.addEventListener("input", () => { initialsInput.value = initialsInput.value.toUpperCase(); });
    initialsLabel.appendChild(initialsInput);
    signatureError.className = "pending-pact-signature-error";
    signatureError.dataset.pendingPactSignatureError = "";
    signatureError.setAttribute("aria-live", "polite");
    acceptButton.textContent = "Sign & accept";
    declineButton.textContent = "Decline";

    acceptButton.addEventListener("click", () => {

        respondToPendingChallenge("accept-pact", actionButtons);

    });

    declineButton.addEventListener("click", () => {

        respondToPendingChallenge("decline-pact", actionButtons);

    });

    actionButtons.append(signature, initialsLabel, signatureError, acceptButton, declineButton);
    container.appendChild(actionButtons);

}


function createChallengeStatusPill(status) {

    const labels = {
        pending: "⏳ Pending",
        active: "● Active",
        completed: "🏆 Completed",
        expired: "Expired"
    };

    const pill = document.createElement("span");

    pill.classList.add("challenge-status-pill", `status-${status}`);
    pill.textContent = labels[status] || status;

    return pill;

}


function appendChallengeDetail(container, title, value) {

    const detail = document.createElement("div");
    const heading = document.createElement("h4");
    const content = document.createElement("p");

    detail.classList.add("challenge-detail");
    heading.textContent = title;
    content.textContent = value;

    detail.append(heading, content);
    container.appendChild(detail);

}


function getRequirementLabel(requirement) {

    const type = typeof requirement === "string" ? requirement : requirement?.type;
    if (type === "custom") return requirement?.customName || "Custom goal";
    return { workouts: "Workouts", hiit: "HIIT sessions", steps: "Steps", pushups: "Pushups", pullups: "Pullups" }[type] || type;

}

function getRequirementText(requirement) {

    return getRequirementLabel(requirement);

}

function getRequirementIconPath(type) {

    return {
        workouts: "assets/gp-images/workout-label.png",
        hiit: "assets/gp-images/hiit-label.png",
        steps: "assets/gp-images/steps-label.png",
        pushups: "assets/gp-images/pushup.png",
        pullups: "assets/gp-images/Pullup.png"
    }[type] || "";

}

function sortRequirementsForDisplay(requirements) {

    const order = { workouts: 0, steps: 1, pushups: 2, pullups: 3, hiit: 4 };

    return [...requirements].sort((first, second) => {

        return (order[first.type] ?? 99) - (order[second.type] ?? 99);

    });

}


function appendRequirementProgress(container, requirement, displayMode = "default") {

    const row = document.createElement("div");
    const label = document.createElement("div");
    const text = document.createElement("span");
    const score = document.createElement("span");
    const meter = document.createElement("div");
    const fill = document.createElement("span");
    const percentage = Math.min((requirement.completed / requirement.targetAmount) * 100, 100);

    row.classList.add("pact-requirement");
    label.classList.add("pact-requirement-label");
    score.textContent = `${requirement.completed.toLocaleString()} / ${requirement.targetAmount.toLocaleString()}${requirement.unit ? ` ${requirement.unit}` : ""}`;

    if (displayMode === "pact") {

        const identity = document.createElement("span");
        const iconFrame = document.createElement("span");
        const icon = document.createElement("img");

        identity.classList.add("pact-requirement-identity");
        iconFrame.classList.add("pact-requirement-icon-frame");
        icon.classList.add("pact-requirement-icon", `type-${requirement.type}`);
        const iconPath = getRequirementIconPath(requirement.type);
        icon.src = iconPath;
        icon.alt = "";
        text.textContent = getRequirementText(requirement);
        if (iconPath) iconFrame.appendChild(icon);
        else iconFrame.textContent = "•";
        identity.append(iconFrame, text);
        label.append(identity, score);

    } else {

        text.textContent = getRequirementLabel(requirement);
        label.append(text, score);

    }
    row.appendChild(label);

    if (displayMode === "pact" && (requirement.type === "hiit" || requirement.type === "workouts")) {

        const markers = document.createElement("div");

        markers.classList.add("pact-requirement-markers", `type-${requirement.type}`);
        markers.setAttribute("aria-label", `${requirement.completed} of ${requirement.targetAmount} ${getRequirementText(requirement.type).toLowerCase()} completed`);
        for (let index = 0; index < requirement.targetAmount; index += 1) {

            const marker = document.createElement("span");
            const image = document.createElement("img");

            marker.classList.add("pact-requirement-marker");
            if (index < requirement.completed) marker.classList.add("is-complete");
            image.src = requirement.type === "hiit" ? "assets/gp-images/HIIT.png" : "assets/gp-images/Workout.png";
            image.alt = "";
            marker.appendChild(image);
            markers.appendChild(marker);

        }
        row.appendChild(markers);

    } else if (displayMode !== "pact" && requirement.type === "hiit") {

        const icons = document.createElement("div");

        icons.classList.add("hiit-icons");
        for (let index = 0; index < requirement.targetAmount; index += 1) {

            const icon = document.createElement("span");
            const image = document.createElement("img");

            icon.classList.add("hiit-icon");
            if (index < requirement.completed) icon.classList.add("is-complete");
            image.src = "assets/gp-images/HIIT.png";
            image.alt = "";
            icon.appendChild(image);
            icons.appendChild(icon);

        }
        row.appendChild(icons);

    } else {

        meter.classList.add("pact-requirement-meter");
        fill.style.width = `${percentage}%`;
        meter.appendChild(fill);
        row.appendChild(meter);

    }

    container.appendChild(row);

}

function appendRequirementTarget(container, requirement, timeframe) {

    const row = document.createElement("div");
    const label = document.createElement("div");
    const text = document.createElement("span");
    const target = document.createElement("span");

    row.classList.add("pact-requirement", "pact-requirement-target");
    label.classList.add("pact-requirement-label");
    text.textContent = getRequirementLabel(requirement);
    target.textContent = `${requirement.targetAmount.toLocaleString()} / ${timeframe}`;
    label.append(text, target);
    row.appendChild(label);
    container.appendChild(row);

}


function getRequirementProgressPercent(requirement) {

    const completed = Number(requirement?.completed);
    const target = Number(requirement?.targetAmount);

    if (!Number.isFinite(completed) || !Number.isFinite(target) || target <= 0) return 0;

    return Math.max(0, Math.min((completed / target) * 100, 100));

}


function formatRequirementProgress(requirement) {

    const completed = Number(requirement?.completed) || 0;
    const target = Number(requirement?.targetAmount) || 0;
    const type = requirement?.type;

    if (type === "workouts" || type === "steps") {

        return `${completed.toLocaleString()} / ${target.toLocaleString()}`;

    }

    return `${completed.toLocaleString()} / ${target.toLocaleString()}${requirement?.unit ? ` ${requirement.unit}` : ""} ${getRequirementLabel(requirement)}`;

}


function createHomeRequirementRing(requirement) {

    const item = document.createElement("span");
    const ring = document.createElement("span");
    const value = document.createElement("strong");
    const label = document.createElement("span");
    const percentage = getRequirementProgressPercent(requirement);
    const completed = Number(requirement?.completed) || 0;
    const target = Number(requirement?.targetAmount) || 0;

    item.className = "home-weekly-pact-requirement";
    ring.className = "home-weekly-pact-ring";
    ring.style.setProperty("--ring-progress", `${percentage}%`);
    value.textContent = requirement.type === "steps"
        ? `${Math.round(percentage)}%`
        : `${completed}/${target}`;
    label.className = "home-weekly-pact-requirement-label";
    label.textContent = getRequirementLabel(requirement);
    ring.appendChild(value);
    item.append(ring, label);

    return item;

}


function renderHomeWeeklyPactCard(challenge) {

    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");
    const participant = (challenge.progress || []).find(item => item.userId === athleteId);
    const card = document.createElement("button");
    const rings = document.createElement("span");
    const copy = document.createElement("span");
    const title = document.createElement("strong");
    const chevron = document.createElement("span");
    const requirements = participant?.requirements || [];
    const visibleRequirements = requirements.length > 3 ? requirements.slice(0, 2) : requirements.slice(0, 3);

    card.type = "button";
    card.className = "home-weekly-pact-card";
    card.setAttribute("aria-label", "Open weekly Pact progress details");
    rings.className = "home-weekly-pact-rings";
    visibleRequirements.forEach(requirement => rings.appendChild(createHomeRequirementRing(requirement)));

    if (requirements.length > 3) {

        const more = document.createElement("span");
        const moreValue = document.createElement("strong");
        const moreLabel = document.createElement("span");

        more.className = "home-weekly-pact-requirement home-weekly-pact-more";
        moreValue.textContent = `+${requirements.length - 2}`;
        moreLabel.textContent = "More";
        more.append(moreValue, moreLabel);
        rings.appendChild(more);

    }

    copy.className = "home-weekly-pact-copy";
    title.textContent = "Weekly pact";
    chevron.className = "home-weekly-pact-chevron";
    chevron.setAttribute("aria-hidden", "true");
    chevron.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg>';
    copy.append(title, chevron);
    card.append(rings, copy);
    card.addEventListener("click", openPactProgressDetails);

    return card;

}


function renderPactProgressDetails(challenge) {

    if (!pactProgressPage || !challenge) return;

    pactProgressPage.innerHTML = "";

    const back = document.createElement("button");
    const heading = document.createElement("h2");
    const dateRange = document.createElement("p");
    const participantList = document.createElement("div");
    const selectedAthleteId = sessionStorage.getItem("gymPactSelectedAthleteId");
    const participants = [...(challenge.progress || [])].sort((first, second) => {

        return first.userId === selectedAthleteId ? -1 : second.userId === selectedAthleteId ? 1 : 0;

    });

    back.className = "pact-progress-back";
    back.type = "button";
    back.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg><span>Home</span>';
    back.addEventListener("click", closePactProgressDetails);
    heading.id = "pact-progress-title";
    heading.textContent = "Pact progress";
    dateRange.className = "pact-progress-dates";
    dateRange.textContent = formatPactComparisonDateRange(challenge.startDate, challenge.endDate);
    participantList.className = "pact-progress-participants";
    participantList.appendChild(createPactComparisonLegend(participants, selectedAthleteId));

    const requirementsForDisplay = participants[0]?.requirements || [];
    requirementsForDisplay.forEach(requirement => participantList.appendChild(createPactComparisonMetric(requirement, participants, selectedAthleteId)));

    const wager = document.createElement("section");
    const wagerTitle = document.createElement("h3");
    const wagerCopy = document.createElement("p");

    wager.className = `pact-progress-wager is-${challenge.wagerType === "reward" ? "reward" : "consequence"}`;
    const icon = document.createElement("span");
    const wagerContent = document.createElement("div");
    const wagerLabel = document.createElement("span");
    const wagerType = document.createElement("small");
    icon.className = "pact-progress-wager-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = challenge.wagerType === "reward"
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="13" rx="2"></rect><path d="M12 8v13M3 12h18M12 8H8.5a2.5 2.5 0 1 1 2.5-2.5V8Zm0 0h3.5A2.5 2.5 0 1 0 13 5.5V8Z"></path></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4m0 0c4-3 7 3 14 0v10c-7 3-10-3-14 0"></path></svg>';
    wagerLabel.textContent = "Wager";
    wagerType.textContent = challenge.wagerType === "reward" ? "Reward" : "Consequence";
    wagerLabel.appendChild(wagerType);
    wagerTitle.appendChild(wagerLabel);
    wagerCopy.textContent = challenge.wagerDescription || "Not set.";
    wagerContent.append(wagerTitle, wagerCopy);
    wager.append(icon, wagerContent);

    if (challenge.status !== "active") {

        const outcome = document.createElement("p");
        outcome.className = "pact-progress-outcome";
        outcome.textContent = getChallengeStatusText(challenge.status, challenge);
        wagerContent.appendChild(outcome);

    }

    pactProgressPage.append(back, heading, dateRange, participantList, wager);

}

function formatPactComparisonDateRange(startDate, endDate) {

    const start = new Date(`${startDate}T12:00:00`);
    const end = new Date(`${endDate}T12:00:00`);
    const startMonth = start.toLocaleDateString(undefined, { month: "short" });
    const endMonth = end.toLocaleDateString(undefined, { month: "short" });
    const year = end.getFullYear();

    return start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()
        ? `${startMonth} ${start.getDate()}–${end.getDate()}, ${year}`
        : `${startMonth} ${start.getDate()}–${endMonth} ${end.getDate()}, ${year}`;

}

function createPactComparisonLegend(participants, selectedAthleteId) {

    const legend = document.createElement("div");
    legend.className = "pact-progress-legend";
    participants.slice(0, 2).forEach((participant, index) => {

        const item = document.createElement("span");
        const dot = document.createElement("i");
        const name = document.createElement("span");
        const qualifier = document.createElement("small");

        item.className = `is-${participant.userId === selectedAthleteId ? "you" : "partner"}`;
        dot.setAttribute("aria-hidden", "true");
        name.textContent = participant.displayName || `Athlete ${index + 1}`;
        if (participant.userId === selectedAthleteId) qualifier.textContent = " · You";
        item.append(dot, name, qualifier);
        legend.appendChild(item);

    });
    return legend;

}

function createPactComparisonMetric(requirementDefinition, participants, selectedAthleteId) {

    const metric = document.createElement("section");
    const title = document.createElement("h3");
    const comparison = document.createElement("div");
    const isSegmented = requirementDefinition.type === "workouts";

    metric.className = "pact-progress-metric";
    title.textContent = getRequirementLabel(requirementDefinition);
    comparison.className = "pact-progress-comparison";
    participants.slice(0, 2).forEach((participant, index) => {

        const requirement = (participant.requirements || []).find(item => (item.progressKey || item.type) === (requirementDefinition.progressKey || requirementDefinition.type));
        comparison.appendChild(createPactComparisonPerson(requirement, participant, selectedAthleteId, requirementDefinition, isSegmented, index));

    });
    metric.append(title, comparison);
    return metric;

}

function createPactComparisonPerson(requirement, participant, selectedAthleteId, requirementDefinition, useSegments, index) {

    const person = document.createElement("div");
    const value = document.createElement("div");
    const achieved = document.createElement("strong");
    const target = document.createElement("span");
    const completed = Number(requirement?.completed) || 0;
    const targetAmount = Number(requirement?.targetAmount) || 0;
    const percent = getRequirementProgressPercent(requirement);
    const isYou = participant.userId === selectedAthleteId;
    const displayName = participant.displayName || `Athlete ${index + 1}`;

    person.className = `pact-progress-person is-${isYou ? "you" : "partner"}`;
    person.setAttribute("aria-label", `${displayName}: ${completed.toLocaleString()} of ${targetAmount.toLocaleString()} ${getRequirementLabel(requirementDefinition)}`);
    value.className = `pact-progress-value${requirementDefinition.type === "steps" ? " is-steps" : ""}`;
    achieved.textContent = completed.toLocaleString();
    target.textContent = `/ ${targetAmount.toLocaleString()}${requirementDefinition.unit ? ` ${requirementDefinition.unit}` : ""}`;
    value.append(achieved, target);
    person.appendChild(value);

    if (useSegments && targetAmount > 0 && targetAmount <= 12) {

        const segments = document.createElement("div");
        const cappedCompleted = Math.min(Math.max(0, Math.floor(completed)), targetAmount);
        segments.className = "pact-progress-segments";
        segments.setAttribute("role", "img");
        segments.setAttribute("aria-label", `${cappedCompleted} of ${targetAmount} complete`);
        for (let index = 0; index < targetAmount; index += 1) {

            const segment = document.createElement("b");
            segment.classList.toggle("is-empty", index >= cappedCompleted);
            segments.appendChild(segment);

        }
        person.appendChild(segments);

    } else {

        const bar = document.createElement("div");
        const fill = document.createElement("span");

        bar.className = "pact-progress-comparison-bar";
        bar.setAttribute("role", "progressbar");
        bar.setAttribute("aria-label", `${displayName} ${getRequirementLabel(requirementDefinition)}`);
        bar.setAttribute("aria-valuemin", "0");
        bar.setAttribute("aria-valuemax", String(Math.max(targetAmount, 0)));
        bar.setAttribute("aria-valuenow", String(Math.max(completed, 0)));
        fill.style.width = `${percent}%`;
        bar.appendChild(fill);
        person.appendChild(bar);

    }

    return person;

}

function createPactStepsStrip(participant, requirement, challenge, { placement = "details" } = {}) {
    const shell = document.createElement("div");
    shell.className = "pact-steps-strip";
    shell.classList.toggle("is-week-strip", placement === "week");
    shell.setAttribute("aria-label", `${participant.userId === sessionStorage.getItem("gymPactSelectedAthleteId") ? "Your" : `${participant.displayName}'s`} daily Steps`);
    const data = pactStepBreakdown?.people?.find(person => person.userId === participant.userId);
    if (!data) { shell.setAttribute("aria-busy", "true"); shell.textContent = "Loading daily steps…"; return shell; }
    const target = Number(requirement.targetAmount) || 0;
    data.days.forEach(day => {
        const button = document.createElement("button"); const weekday = document.createElement("span"); const ring = document.createElement("span"); const date = document.createElement("b"); const total = document.createElement("small");
        const own = participant.userId === sessionStorage.getItem("gymPactSelectedAthleteId");
        button.type = "button"; button.className = "pact-steps-day"; button.disabled = Boolean(day.isFuture) || day.isEligible === false;
        if (day.isToday) button.setAttribute("aria-current", "date");
        weekday.textContent = new Date(`${day.localDate}T12:00:00`).toLocaleDateString(undefined, { weekday: "narrow" });
        date.textContent = new Date(`${day.localDate}T12:00:00`).getDate();
        const amount = day.total === null ? 0 : Number(day.total);
        const formattedTotal = day.total === null ? "—" : amount >= 1000 ? `${(amount / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k` : amount.toLocaleString();
        ring.className = "pact-steps-ring"; ring.style.setProperty("--step-fill", `${day.total === null || day.isFuture ? 0 : Math.min(100, day.suggestedSteps ? (amount / day.suggestedSteps) * 100 : 100)}%`);
        if (placement === "week") { const amountInside = document.createElement("b"); amountInside.textContent = formattedTotal; ring.appendChild(amountInside); }
        else ring.appendChild(date);
        total.textContent = day.total === null ? "—" : amount >= 1000 ? `${(amount / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k` : amount.toLocaleString();
        button.setAttribute("aria-label", `${day.localDate}: ${day.isEligible === false ? "before pact activation" : day.total === null ? "no entry" : `${amount.toLocaleString()} steps`}${day.isToday ? ", today" : ""}`);
        button.append(weekday, ring);
        if (placement !== "week") button.appendChild(total);
        if (!button.disabled) button.addEventListener("click", () => own ? openDailyStepsForDate(day.localDate) : showPartnerStepsReadOnly(participant.displayName, day));
        shell.appendChild(button);
    });
    if (placement !== "week" && Number(data.total) >= target) {
        const note = document.createElement("p"); note.className = "pact-steps-guide";
        note.textContent = "Weekly goal reached";
        shell.appendChild(note);
    }
    return shell;
}

async function loadPactStepBreakdown(challenge) {
    const token = sessionStorage.getItem("gymPactSessionToken");
    if (!token || !challenge?.id) return;
    if (pactStepBreakdownPactId === challenge.id && pactStepBreakdownRequest) return pactStepBreakdownRequest;
    const requestedPactId = challenge.id;
    pactStepBreakdownPactId = requestedPactId;
    pactStepBreakdownRequest = (async () => {
    try {
        const { data, error } = await GymPactSupabase.getClient().functions.invoke("get-step-breakdown", { body: { sessionToken: token, pactId: challenge.id } });
        if (error || data?.error) throw error || new Error(data.error);
        if (currentChallenge?.id !== requestedPactId) return;
        pactStepBreakdown = data;
        if (pactProgressDetailsOpen) renderPactProgressDetails(currentChallenge);
        if (activeDashboardTab === "progress") renderProgressRace();
    } catch (error) { console.warn("Unable to load daily Steps", error); }
    })();
    return pactStepBreakdownRequest;
}

function openDailyStepsForDate(localDate) {
    openExerciseSetModal("Steps");
    const input = document.getElementById("daily-step-date");
    input.value = localDate; input.dispatchEvent(new Event("change"));
}

function showPartnerStepsReadOnly(name, day) {
    const existing = document.getElementById("partner-steps-read-only"); existing?.remove();
    const modal = document.createElement("div"); modal.id = "partner-steps-read-only"; modal.className = "modal"; modal.style.display = "flex";
    modal.innerHTML = `<div class="modal-content exercise-modal-content"><h2>${name}'s steps</h2><p>${new Date(`${day.localDate}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</p><p><strong>${day.total === null ? "No total recorded" : `${Number(day.total).toLocaleString()} steps`}</strong></p><p>${day.suggestedSteps.toLocaleString()} suggested steps</p><div class="modal-buttons"><button type="button">Close</button></div></div>`;
    modal.querySelector("button").addEventListener("click", () => modal.remove()); document.body.appendChild(modal);
}


function openPactProgressDetails() {

    if (!currentChallenge || currentChallenge.status !== "active" || !pactProgressPage) return;

    pactProgressHomeScrollTop = dashboardContent?.scrollTop || 0;
    pactProgressDetailsOpen = true;
    document.body.classList.add("is-home-pact-detail");
    document.body.classList.remove("is-home-month-detail");
    renderPactProgressDetails(currentChallenge);
    dashboardTabContent.forEach(content => {
        content.hidden = true;
    });
    pactProgressPage.hidden = false;
    pactProgressPage.style.display = "grid";
    if (dashboardContent) dashboardContent.scrollTop = 0;
    pactProgressPage.focus({ preventScroll: true });

}


function closePactProgressDetails() {

    if (!pactProgressDetailsOpen) return;

    pactProgressDetailsOpen = false;
    document.body.classList.remove("is-home-pact-detail");
    document.body.classList.remove("is-home-month-detail");
    pactProgressPage.hidden = true;
    pactProgressPage.style.display = "none";
    dashboardTabContent.forEach(content => {
        content.hidden = content.dataset.dashboardTabContent !== activeDashboardTab;
    });
    if (dashboardContent) dashboardContent.scrollTop = pactProgressHomeScrollTop;
    currentChallengeContainer.querySelector(".home-weekly-pact-card")?.focus({ preventScroll: true });

}


function showDashboardTab(tab) {

    document.body.classList.remove("is-home-pact-detail");
    document.body.classList.remove("is-home-month-detail");
    homeMonthPactDetailOpen = false;
    if (homeMonthPactDetail) homeMonthPactDetail.hidden = true;
    pactProgressDetailsOpen = false;
    if (pactProgressPage) {

        pactProgressPage.hidden = true;
        pactProgressPage.style.display = "none";

    }
    activeDashboardTab = tab;
    document.body.classList.toggle("is-overview-tab", tab === "overview");
    document.body.classList.toggle("is-progress-tab", tab === "progress");
    document.body.classList.toggle("is-pact-tab", tab === "pact");
    if (dashboardContent) dashboardContent.scrollTop = 0;

    dashboardTabs.forEach(button => {

        const active = button.id === `${tab}-tab`;

        button.classList.toggle("is-active", active);
        button.setAttribute("aria-selected", String(active));

    });
    dashboardTabContent.forEach(content => {

        content.hidden = content.dataset.dashboardTabContent !== tab;

    });
    if (tab === "overview") refreshHomeGreeting();

    renderExerciseTrackers();

    if (tab === "activity") loadActivityWorkouts();
    if (tab === "track" && !exerciseTrackersLoaded) loadExerciseTrackers();
    if (tab === "progress") {
        renderProgressRace();
    }
    if (tab === "pact") showPactType();

}

function showPactType() {

    if (pactMonthPactContent && monthPactContent.parentElement !== pactMonthPactContent) {

        pactMonthPactContent.appendChild(monthPactContent);

    }

    renderMonthPact();
    loadMonthlyPact();

}

function getActivityDateKey(value) {

    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: GYMPACT_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date(value));
    const parsed = Object.fromEntries(parts.map(part => [part.type, part.value]));

    return `${parsed.year}-${parsed.month}-${parsed.day}`;

}

function formatActivityTimestamp(value) {

    const date = new Date(value);
    const dateKey = getActivityDateKey(date);
    const today = getCalendarDayInGymPactTimeZone();
    const time = new Intl.DateTimeFormat("en-US", {
        timeZone: GYMPACT_TIME_ZONE,
        hour: "numeric",
        minute: "2-digit"
    }).format(date);

    if (dateKey === today) return `Today at ${time}`;
    if (dateKey === addCalendarDays(today, -1)) return `Yesterday at ${time}`;

    const dateLabel = new Intl.DateTimeFormat("en-US", {
        timeZone: GYMPACT_TIME_ZONE,
        month: "short",
        day: "numeric"
    }).format(date);

    const workoutYear = new Intl.DateTimeFormat("en-US", {
        timeZone: GYMPACT_TIME_ZONE,
        year: "numeric"
    }).format(date);
    const currentYear = new Intl.DateTimeFormat("en-US", {
        timeZone: GYMPACT_TIME_ZONE,
        year: "numeric"
    }).format(new Date());

    return `${dateLabel}${workoutYear === currentYear ? "" : `, ${workoutYear}`} at ${time}`;

}

function formatActivityMonth(value) {

    return new Intl.DateTimeFormat("en-US", {
        timeZone: GYMPACT_TIME_ZONE,
        month: "long",
        year: "numeric"
    }).format(new Date(value));

}

function formatMonthlyPactMonth(value) {

    if (!value) return "";
    return new Intl.DateTimeFormat("en-US", {
        timeZone: GYMPACT_TIME_ZONE,
        month: "long",
        year: "numeric"
    }).format(new Date(`${value}T12:00:00Z`));

}

function parseActivityMuscles(muscles) {

    try {

        const parsed = JSON.parse(muscles);

        if (Array.isArray(parsed)) return parsed.filter(item => typeof item === "string" && item.trim());

    } catch {

        return typeof muscles === "string" ? muscles.split(", ").filter(Boolean) : [];

    }

    return [];

}

function getActivityMeasurements(workout) {

    if (Array.isArray(workout.measurements)) {

        return workout.measurements.filter(measurement => (
            measurement && Number(measurement.amount) > 0 && typeof measurement.unit === "string"
        ));

    }

    return Number(workout.duration_minutes) > 0
        ? [{ amount: Number(workout.duration_minutes), unit: "minutes" }]
        : [];

}

function formatActivityMeasurement(measurement) {

    const unit = { minutes: "min", reps: "reps", sets: "sets", miles: "mi", steps: "steps" }[measurement.unit] || measurement.unit;

    return `${Number(measurement.amount).toLocaleString()} ${unit}`;

}

function getActivityInitials(name) {

    return String(name || "GymPact athlete")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part[0])
        .join("")
        .toUpperCase();

}

function renderAvatarImage(image, initialsElement, displayName, photoUrl = null) {

    const initials = getActivityInitials(displayName);

    initialsElement.textContent = initials;
    initialsElement.hidden = false;
    image.hidden = true;
    image.removeAttribute("src");
    delete image.dataset.photoUrl;

    if (!photoUrl) return;

    image.dataset.photoUrl = photoUrl;
    image.onload = () => {

        if (image.dataset.photoUrl !== photoUrl) return;
        image.hidden = false;
        initialsElement.hidden = true;

    };
    image.onerror = () => {

        if (image.dataset.photoUrl !== photoUrl) return;
        image.hidden = true;
        initialsElement.hidden = false;

    };
    image.src = photoUrl;

}

function renderProfileAvatar({ displayName = currentUser, photoUrl = null } = {}) {

    profileDisplayName = displayName;
    profilePhotoUrl = photoUrl;
    localStorage.setItem("currentUser", displayName);
    if (displayName && (displayName !== "Athlete" || savedHomeGreetingName)) {
        savedHomeGreetingName = String(displayName).trim();
    }
    refreshHomeGreeting();
    renderAvatarImage(profileMenuImage, profileMenuInitials, displayName, photoUrl);
    renderAvatarImage(
        profilePageImage,
        profilePageInitials,
        displayName,
        photoUrl
    );
    profilePageName.textContent = displayName;

}

function closeProfileMenu({ restoreFocus = false } = {}) {

    if (profileActionsMenu.hidden) return;
    profileActionsMenu.hidden = true;
    profileMenuButton.setAttribute("aria-expanded", "false");
    if (restoreFocus) profileMenuButton.focus();

}

function openProfileMenu() {

    profileActionsMenu.hidden = false;
    profileMenuButton.setAttribute("aria-expanded", "true");

}

function openProfilePage() {

    closeProfileMenu();
    profilePage.hidden = false;
    closeProfilePageButton.focus();

}

function closeProfilePage() {

    profilePage.hidden = true;
    profileMenuButton.focus();


}

function setProfilePhotoError(message = "") {

    profilePhotoError.textContent = message;
    profilePhotoError.hidden = !message;

}

function closeProfilePhotoModal() {

    profilePhotoModal.style.display = "none";
    profilePhotoInput.value = "";
    setProfilePhotoError();

}

function openProfilePhotoModal() {

    profilePhotoInput.value = "";
    setProfilePhotoError();
    removeProfilePhotoButton.hidden = !profilePhotoUrl;
    profilePhotoModal.style.display = "flex";

}

async function loadProfilePhoto() {

    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const userId = sessionStorage.getItem("gymPactSelectedAthleteId");

    if (!sessionToken || !userId) return;

    try {
        const { data, error } = await GymPactSupabase.getClient().functions.invoke("profile", {
            body: { action: "get", sessionToken }
        });

        if (error || data?.error) throw error || new Error(data.error);
        renderProfileAvatar({ displayName: data.displayName || currentUser, photoUrl: data.photoUrl || null });

    } catch (error) {

        console.error("Unable to load profile photo.", error);
        renderProfileAvatar();

    }

}

async function saveProfilePhoto() {

    const photo = profilePhotoInput.files?.[0];
    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const userId = sessionStorage.getItem("gymPactSelectedAthleteId");

    if (!photo) {

        setProfilePhotoError("Choose a photo first.");
        return;

    }

    if (!sessionToken || !userId) return;

    saveProfilePhotoButton.disabled = true;
    setProfilePhotoError();

    try {

        const form = new FormData();
        form.append("action", "update");
        form.append("sessionToken", sessionToken);
        form.append("photo", photo);
        const { data, error } = await GymPactSupabase.getClient().functions.invoke("profile", { body: form });

        if (error || data?.error) throw error || new Error(data.error);
        renderProfileAvatar({ displayName: data.displayName || currentUser, photoUrl: data.photoUrl || null });
        closeProfilePhotoModal();

    } catch (error) {

        setProfilePhotoError(error?.message || "Unable to save your profile photo.");

    } finally {

        saveProfilePhotoButton.disabled = false;

    }

}

async function removeProfilePhoto() {

    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const userId = sessionStorage.getItem("gymPactSelectedAthleteId");

    if (!sessionToken || !userId) return;

    removeProfilePhotoButton.disabled = true;
    setProfilePhotoError();

    try {

        const { data, error } = await GymPactSupabase.getClient().functions.invoke("profile", {
            body: { action: "remove", sessionToken }
        });

        if (error || data?.error) throw error || new Error(data.error);
        renderProfileAvatar({ displayName: data.displayName || currentUser, photoUrl: null });
        closeProfilePhotoModal();

    } catch (error) {

        setProfilePhotoError(error?.message || "Unable to remove your profile photo.");

    } finally {

        removeProfilePhotoButton.disabled = false;

    }

}

function closeActivityMenus() {

    document.querySelectorAll(".activity-card-menu").forEach(menu => { menu.hidden = true; });
    document.querySelectorAll(".activity-card-menu-toggle").forEach(button => {

        button.setAttribute("aria-expanded", "false");

    });

}

function openActivityPhoto(photo) {

    activityPhotoFull.src = photo.src;
    activityPhotoFull.alt = photo.alt;
    activityPhotoDialog.showModal();

}

function createActivityText(tagName, className, text) {

    const element = document.createElement(tagName);
    element.className = className;
    element.textContent = text;
    return element;

}

function createActivityIcon(svg) {

    const icon = document.createElement("span");
    icon.className = "activity-inline-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = svg;
    return icon;

}

function getMonthlyCompletionMessage(completion) {

    const athlete = completion.athlete_name || "An athlete";
    return `${athlete} completed their Month-long goal on GymPact!`;

}

function getMonthlyCompletionBrandAssets() {

    if (!monthlyCompletionBrandAssetsPromise) {

        monthlyCompletionBrandAssetsPromise = Promise.all([
            fetch(new URL("assets/gp-images/logo.png", window.location.href)).then(response => {

                if (!response.ok) throw new Error("The GymPact logo is unavailable.");
                return response.blob();

            }).then(blob => createImageBitmap(blob)),
            fetch(new URL("assets/gp-images/gympact-wordmark.png", window.location.href)).then(response => {

                if (!response.ok) throw new Error("The GymPact wordmark is unavailable.");
                return response.blob();

            }).then(blob => createImageBitmap(blob))
        ]);

    }

    return monthlyCompletionBrandAssetsPromise;

}

function drawShareRoundedRect(context, x, y, width, height, radius) {

    const corner = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + corner, y);
    context.arcTo(x + width, y, x + width, y + height, corner);
    context.arcTo(x + width, y + height, x, y + height, corner);
    context.arcTo(x, y + height, x, y, corner);
    context.arcTo(x, y, x + width, y, corner);
    context.closePath();

}

function drawShareWrappedText(context, text, x, y, width, lineHeight) {

    const words = String(text || "").split(/\s+/).filter(Boolean);
    let line = "";
    let cursorY = y;

    words.forEach(word => {

        const nextLine = line ? `${line} ${word}` : word;
        if (line && context.measureText(nextLine).width > width) {

            context.fillText(line, x, cursorY);
            cursorY += lineHeight;
            line = word;

        } else {

            line = nextLine;

        }

    });

    if (line) context.fillText(line, x, cursorY);
    return cursorY;

}

async function createMonthlyCompletionShareImage(completion) {

    if (!completion.photo_url) throw new Error("The proof photo is unavailable.");

    const [response, [brandIcon, brandWordmark]] = await Promise.all([
        fetch(completion.photo_url),
        getMonthlyCompletionBrandAssets()
    ]);
    if (!response.ok) throw new Error("The proof photo is unavailable.");
    const image = await createImageBitmap(await response.blob());
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser cannot prepare this share image.");

    context.fillStyle = "#101312";
    context.fillRect(0, 0, canvas.width, canvas.height);
    drawShareRoundedRect(context, 24, 24, 1032, 1302, 38);
    context.fillStyle = "#171b1a";
    context.fill();
    context.lineWidth = 15;
    context.strokeStyle = "#c9a64d";
    context.stroke();

    const confetti = [[84, 104, 18, 7], [172, 150, 7, 20], [272, 88, 20, 8], [398, 126, 8, 19], [502, 76, 20, 8], [658, 142, 8, 20], [786, 90, 19, 8], [914, 132, 8, 20], [976, 84, 19, 8]];
    context.fillStyle = "#d7b85b";
    confetti.forEach(([x, y, width, height], index) => {

        context.save();
        context.translate(x, y);
        context.rotate((index % 2 ? 1 : -1) * .52);
        context.fillRect(-width / 2, -height / 2, width, height);
        context.restore();

    });

    context.fillStyle = "#d8b85b";
    context.font = "700 28px system-ui, sans-serif";
    context.letterSpacing = "4px";
    context.fillText("MONTH PACT COMPLETE", 88, 154);
    context.letterSpacing = "0px";
    context.fillStyle = "#f1f3f2";
    context.font = "800 48px system-ui, sans-serif";
    context.fillText(completion.month_label || "GymPact", 88, 220);

    const frame = { x: 88, y: 270, width: 904, height: 650 };
    drawShareRoundedRect(context, frame.x, frame.y, frame.width, frame.height, 25);
    context.save();
    context.clip();
    const scale = Math.min(frame.width / image.width, frame.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    context.fillStyle = "#070909";
    context.fillRect(frame.x, frame.y, frame.width, frame.height);
    context.drawImage(image, frame.x + (frame.width - width) / 2, frame.y + (frame.height - height) / 2, width, height);
    context.restore();
    image.close();

    context.fillStyle = "#f5f6f5";
    context.font = "800 42px system-ui, sans-serif";
    const lastTextY = drawShareWrappedText(context, getMonthlyCompletionMessage(completion), 88, 1005, 904, 55);
    context.fillStyle = "#c7cecb";
    context.font = "500 30px system-ui, sans-serif";
    context.fillText(completion.monthly_goal ? `Goal: ${completion.monthly_goal}` : "GymPact", 88, Math.min(lastTextY + 64, 1234));
    const logoSize = 48;
    const wordmarkWidth = 316;
    const wordmarkHeight = wordmarkWidth * (brandWordmark.height / brandWordmark.width);
    const logoY = 1237;
    context.drawImage(brandIcon, 88, logoY, logoSize, logoSize);
    context.drawImage(brandWordmark, 153, logoY + (logoSize - wordmarkHeight) / 2, wordmarkWidth, wordmarkHeight);

    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Your browser could not create the share image.");
    return new File([blob], "gympact-month-pact-complete.png", { type: "image/png" });

}

async function shareMonthlyCompletion(completion, button) {

    const originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = "Preparing…";
    const text = `${getMonthlyCompletionMessage(completion)} ${completion.month_label || ""}`.trim();

    try {

        const file = await createMonthlyCompletionShareImage(completion);
        const payload = { title: "GymPact Month Pact complete", text, files: [file] };

        if (navigator.share && (!navigator.canShare || navigator.canShare(payload))) {

            await navigator.share(payload);

        } else if (navigator.clipboard?.writeText) {

            await navigator.clipboard.writeText(text);
            button.textContent = "Copied";
            window.setTimeout(() => { button.textContent = originalLabel; }, 1600);

        } else {

            throw new Error("Sharing is not available in this browser.");

        }

    } catch (error) {

        if (error?.name !== "AbortError") {

            console.error("Unable to share Month Pact completion.", error);
            button.textContent = "Try again";
            window.setTimeout(() => { button.textContent = originalLabel; }, 1600);

        }

    } finally {

        button.disabled = false;

    }

}

function renderActivityWorkouts() {

    activityWorkoutsContainer.innerHTML = "";

    if (!activityWorkouts.length) {

        const emptyState = document.createElement("div");
        emptyState.className = "activity-empty-state";
        emptyState.appendChild(createActivityText("p", "", activityLoadError ? "Unable to load shared workouts." : "No shared workouts yet."));
        if (activityLoadError) {

            const retry = document.createElement("button");
            retry.type = "button";
            retry.textContent = "Retry";
            retry.addEventListener("click", () => loadActivityWorkouts({ reset: true }));
            emptyState.appendChild(retry);

        }
        activityWorkoutsContainer.appendChild(emptyState);
        return;

    }

    const grouped = new Map();

    activityWorkouts.forEach(workout => {

        const group = formatActivityMonth(workout.logged_at);
        if (!grouped.has(group)) grouped.set(group, []);
        grouped.get(group).push(workout);

    });

    const selectedAthleteId = sessionStorage.getItem("gymPactSelectedAthleteId");

    let renderedPhotoCount = 0;

    grouped.forEach((workouts, month) => {

        const section = document.createElement("section");
        section.className = "activity-month-group";
        const heading = document.createElement("h4");
        heading.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2"></rect><path d="M8 3v4M16 3v4M3.5 10h17M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01M16 17.5h.01"></path></svg><span></span>';
        heading.querySelector("span").textContent = month;
        section.appendChild(heading);

        workouts.forEach(workout => {

            const isMonthlyCompletion = workout.activity_type === "monthly_goal_completion";
            const completionMonthLabel = isMonthlyCompletion ? formatMonthlyPactMonth(workout.month_start) : "";
            const card = document.createElement("article");
            card.className = `activity-card${isMonthlyCompletion ? " activity-month-pact-completion" : ""}`;
            const header = document.createElement("header");
            header.className = "activity-card-header";
            const avatar = createActivityText("span", "activity-avatar", getActivityInitials(workout.athlete_name));
            const identity = document.createElement("div");
            identity.className = "activity-identity";
            identity.append(
                createActivityText("h5", "activity-athlete-name", workout.athlete_name || "GymPact athlete"),
                createActivityText("p", "activity-timestamp", formatActivityTimestamp(workout.logged_at)),
            );
            header.append(avatar, identity);

            if (isMonthlyCompletion) {

                const badge = document.createElement("span");
                badge.className = "activity-month-pact-badge";
                badge.append(
                    createActivityIcon('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3M5.64 5.64l2.12 2.12M3 12h3M5.64 18.36l2.12-2.12M12 18v3M18.36 18.36l-2.12-2.12M18 12h3M18.36 5.64l-2.12 2.12"></path><circle cx="12" cy="12" r="3"></circle></svg>'),
                    document.createTextNode("Month Pact")
                );
                header.appendChild(badge);

            } else if (workout.user_id === selectedAthleteId) {

                const menuWrap = document.createElement("div");
                menuWrap.className = "activity-card-menu-wrap";
                const toggle = document.createElement("button");
                toggle.type = "button";
                toggle.className = "activity-card-menu-toggle";
                toggle.setAttribute("aria-label", `Actions for ${workout.athlete_name}'s workout`);
                toggle.setAttribute("aria-expanded", "false");
                toggle.textContent = "•••";
                const menu = document.createElement("div");
                menu.className = "activity-card-menu";
                menu.hidden = true;
                const edit = document.createElement("button");
                edit.type = "button";
                edit.textContent = "Edit";
                edit.addEventListener("click", () => openWorkoutEditor(workout));
                menu.appendChild(edit);
                toggle.addEventListener("click", event => {

                    event.stopPropagation();
                    const willOpen = menu.hidden;
                    closeActivityMenus();
                    menu.hidden = !willOpen;
                    toggle.setAttribute("aria-expanded", String(willOpen));

                });
                menuWrap.append(toggle, menu);
                header.appendChild(menuWrap);

            }

            card.appendChild(header);

            if (workout.photo_url) {

                const photo = document.createElement("img");
                photo.className = "activity-workout-photo";
                photo.src = workout.photo_url;
                photo.loading = renderedPhotoCount < 2 ? "eager" : "lazy";
                photo.decoding = "async";
                if (renderedPhotoCount < 2) photo.fetchPriority = "high";
                renderedPhotoCount += 1;
                photo.alt = isMonthlyCompletion
                    ? `Month Pact proof for ${workout.athlete_name}`
                    : `Workout proof for ${workout.activity_name || workout.athlete_name}`;
                photo.tabIndex = 0;
                photo.setAttribute("role", "button");
                photo.addEventListener("click", () => openActivityPhoto(photo));
                photo.addEventListener("keydown", event => {

                    if (event.key === "Enter" || event.key === " ") {

                        event.preventDefault();
                        openActivityPhoto(photo);

                    }

                });
                card.appendChild(photo);

            }

            if (isMonthlyCompletion) {

                card.appendChild(createActivityText("p", "activity-summary activity-month-pact-message", getMonthlyCompletionMessage(workout)));
                if (completionMonthLabel) card.appendChild(createActivityText("p", "activity-details", completionMonthLabel));
                if (workout.monthly_goal) card.appendChild(createActivityText("p", "activity-notes activity-month-pact-goal", `Goal: ${workout.monthly_goal}`));

                if (workout.user_id === selectedAthleteId) {

                    const share = document.createElement("button");
                    share.type = "button";
                    share.className = "activity-month-pact-share";
                    share.setAttribute("aria-label", `Share ${workout.athlete_name}'s ${completionMonthLabel || "Month Pact"} completion`);
                    share.append(
                        createActivityIcon('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m21 3-7.5 18-3.7-7.8L2 9.5 21 3Z"></path><path d="m9.8 13.2 4.7-4.7"></path></svg>'),
                        document.createTextNode("Share")
                    );
                    share.addEventListener("click", () => shareMonthlyCompletion({ ...workout, month_label: completionMonthLabel }, share));
                    card.appendChild(share);

                }

            } else {

                const measurements = getActivityMeasurements(workout);
                if (measurements.length) card.appendChild(createActivityText("p", "activity-summary", measurements.map(formatActivityMeasurement).join(" · ")));

                const muscles = parseActivityMuscles(workout.muscles);
                if (muscles.length) card.appendChild(createActivityText("p", "activity-details", muscles.join(" · ")));
                if (workout.notes) card.appendChild(createActivityText("p", "activity-notes", workout.notes));

            }

            section.appendChild(card);

        });

        activityWorkoutsContainer.appendChild(section);

    });

    if (activityHasMore || activityLoadError) {

        const controls = document.createElement("div");
        controls.className = "activity-load-more";
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = activityLoadError ? "Retry loading workouts" : activityWorkoutsLoading ? "Loading workouts…" : "Load more workouts";
        button.disabled = activityWorkoutsLoading;
        button.addEventListener("click", () => loadActivityWorkouts({ nextPage: true }));
        controls.appendChild(button);
        activityWorkoutsContainer.appendChild(controls);

        activityLoadObserver?.disconnect();
        if (activityHasMore && !activityLoadError && "IntersectionObserver" in window) {

            activityLoadObserver = new IntersectionObserver(entries => {

                if (entries.some(entry => entry.isIntersecting)) loadActivityWorkouts({ nextPage: true });

            }, { rootMargin: "400px 0px" });
            activityLoadObserver.observe(controls);

        }

    }

}

async function loadActivityWorkouts({ reset = false, nextPage = false } = {}) {

    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    if (!sessionToken || !activityWorkoutsContainer) return;
    if (activityWorkoutsLoading || (!reset && !nextPage && activityWorkoutsLoaded) || (nextPage && !activityHasMore)) return;

    activityWorkoutsLoading = true;
    activityLoadError = false;
    if (nextPage) renderActivityWorkouts();

    try {

        const { data, error } = await GymPactSupabase.getClient().functions.invoke("list-workouts", {
            body: {
                sessionToken,
                dataEnvironment: "production",
                activityFeed: true,
                limit: ACTIVITY_PAGE_SIZE,
                cursor: reset ? null : activityNextCursor
            }
        });
        if (error || !Array.isArray(data?.workouts)) throw error || new Error("Workout history was unavailable.");
        const pageWorkouts = data.workouts;
        const existingIds = reset ? new Set() : new Set(activityWorkouts.map(workout => workout.id));
        activityWorkouts = (reset ? pageWorkouts : [...activityWorkouts, ...pageWorkouts.filter(workout => !existingIds.has(workout.id))])
            .sort((a, b) => new Date(b.logged_at) - new Date(a.logged_at));
        activityNextCursor = data.nextCursor || null;
        activityHasMore = Boolean(data.hasMore);
        activityWorkoutsLoaded = true;

    } catch (error) {

        console.error("Unable to load Activity.", error);
        activityLoadError = true;

    } finally {

        activityWorkoutsLoading = false;
        renderActivityWorkouts();

    }

}

function formatGymPactDateTimeInput(value) {

    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: GYMPACT_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).formatToParts(new Date(value));
    const parsed = Object.fromEntries(parts.map(part => [part.type, part.value]));

    return `${parsed.year}-${parsed.month}-${parsed.day}T${parsed.hour}:${parsed.minute}`;

}

function gymPactDateTimeToISOString(value) {

    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
    if (!match) return null;

    const [, year, month, day, hour, minute] = match;
    const wallClock = Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
    const zoneParts = new Intl.DateTimeFormat("en-CA", {
        timeZone: GYMPACT_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).formatToParts(new Date(wallClock));
    const parsed = Object.fromEntries(zoneParts.map(part => [part.type, part.value]));
    const displayedAsUtc = Date.UTC(
        Number(parsed.year),
        Number(parsed.month) - 1,
        Number(parsed.day),
        Number(parsed.hour),
        Number(parsed.minute)
    );

    return new Date(wallClock - (displayedAsUtc - wallClock)).toISOString();

}

function setEditWorkoutError(message = "") {

    editWorkoutError.textContent = message;
    editWorkoutError.hidden = !message;

}

function createEditMeasurementRow(measurement) {

    const row = document.createElement("div");
    row.className = "edit-workout-measurement";
    const amount = document.createElement("input");
    amount.type = "number";
    amount.min = "1";
    amount.step = "1";
    amount.inputMode = "numeric";
    amount.value = String(measurement.amount);
    amount.setAttribute("aria-label", "Measurement amount");
    const unit = document.createElement("select");
    unit.setAttribute("aria-label", "Measurement unit");
    ["minutes", "reps", "sets", "miles", "steps"].forEach(value => {

        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        option.selected = value === measurement.unit;
        unit.appendChild(option);

    });
    row.append(amount, unit);
    editWorkoutMeasurements.appendChild(row);

}

function openWorkoutEditor(workout) {

    closeActivityMenus();
    editingWorkout = workout;
    editWorkoutDateTime.value = formatGymPactDateTimeInput(workout.logged_at);
    editWorkoutNotes.value = workout.notes || "";
    editWorkoutMuscles.innerHTML = "";
    const selectedMuscles = new Set(parseActivityMuscles(workout.muscles));

    ACTIVITY_MUSCLES.forEach(muscle => {

        const label = document.createElement("label");
        const input = document.createElement("input");
        input.type = "checkbox";
        input.value = muscle;
        input.checked = selectedMuscles.has(muscle);
        label.append(input, document.createTextNode(muscle));
        editWorkoutMuscles.appendChild(label);

    });

    editWorkoutMeasurements.innerHTML = "";
    getActivityMeasurements(workout).forEach(createEditMeasurementRow);
    setEditWorkoutError();
    editWorkoutModal.style.display = "flex";

}

function closeWorkoutEditor() {

    editingWorkout = null;
    editWorkoutModal.style.display = "none";
    setEditWorkoutError();

}

async function saveWorkoutEdit() {

    if (!editingWorkout) return;

    const editedWorkout = editingWorkout;

    const muscles = Array.from(editWorkoutMuscles.querySelectorAll("input:checked"))
        .map(input => input.value);
    const measurements = Array.from(editWorkoutMeasurements.querySelectorAll(".edit-workout-measurement"))
        .map(row => ({
            amount: Number(row.querySelector("input").value),
            unit: row.querySelector("select").value
        }));
    const loggedAt = gymPactDateTimeToISOString(editWorkoutDateTime.value);

    if (!loggedAt || new Date(loggedAt) > new Date()) {

        setEditWorkoutError("Choose a valid workout date and time that is not in the future.");
        return;

    }

    if (!muscles.length) {

        setEditWorkoutError("Select at least one muscle group.");
        return;

    }

    if (!measurements.length || measurements.some(item => !Number.isInteger(item.amount) || item.amount <= 0)) {

        setEditWorkoutError("Each measurement needs a whole number greater than zero.");
        return;

    }

    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const userId = sessionStorage.getItem("gymPactSelectedAthleteId");
    if (!sessionToken || !userId) {

        setEditWorkoutError("Please unlock GymPact and choose your athlete first.");
        return;

    }

    saveEditWorkoutButton.disabled = true;
    setEditWorkoutError();

    try {

        const { data, error } = await GymPactSupabase.getClient().functions.invoke("edit-workout", {
            headers: { "x-gympact-edit-client": "v4" },
            body: {
                sessionToken,
                userId,
                workoutId: String(editedWorkout.id).replace(/^workout:/, ""),
                muscles,
                measurements,
                notes: editWorkoutNotes.value,
                loggedAt,
                dataEnvironment: "production"
            }
        });
        if (error) {

            const details = await error.context?.json().catch(() => null);
            throw new Error(details?.error || "Couldn’t reach the workout save service. [EDIT-NETWORK]");

        }
        if (data?.error) throw new Error(data.error);

        const savedWorkout = data?.workout;

        if (savedWorkout?.id && savedWorkout?.logged_at) {

            const activityId = String(editedWorkout.id);

            activityWorkouts = activityWorkouts.map(workout => {

                if (workout.id !== activityId && workout.id !== savedWorkout.id) return workout;

                return {
                    ...workout,
                    activity_name: muscles.join(" · "),
                    muscles: JSON.stringify(muscles),
                    measurements,
                    notes: editWorkoutNotes.value.trim() || null,
                    logged_at: savedWorkout.logged_at
                };

            }).sort((a, b) => new Date(b.logged_at) - new Date(a.logged_at));

        }

        closeWorkoutEditor();
        renderActivityWorkouts();
        await Promise.all([loadActivityWorkouts({ reset: true }), refreshDashboard()]);

    } catch (error) {

        console.error("Unable to edit workout.", error);
        setEditWorkoutError(error?.message || "Unable to update workout. [EDIT-CLIENT]");

    } finally {

        saveEditWorkoutButton.disabled = false;

    }

}

closeActivityPhotoButton.addEventListener("click", () => activityPhotoDialog.close());
activityPhotoDialog.addEventListener("click", event => {

    if (event.target === activityPhotoDialog) activityPhotoDialog.close();

});
cancelEditWorkoutButton.addEventListener("click", closeWorkoutEditor);
editWorkoutModal.addEventListener("click", event => {

    if (event.target === editWorkoutModal) closeWorkoutEditor();

});
saveEditWorkoutButton.addEventListener("click", saveWorkoutEdit);
document.addEventListener("click", event => {

    if (!event.target.closest(".activity-card-menu-wrap")) closeActivityMenus();

});


function addProgressDays(startDate, endDate) {

    const days = [];
    const cursor = new Date(`${startDate}T12:00:00Z`);
    const end = new Date(`${endDate}T12:00:00Z`);

    // A weekly Pact's deadline is inclusive. Some stored weekly ranges span
    // eight calendar dates (for example, Sunday through the following Sunday),
    // so build the full inclusive range first and display the seven dates that
    // lead into the deadline. This keeps a workout logged on deadline Sunday
    // visible instead of dropping it after the first seven dates.
    while (cursor <= end) {

        days.push(cursor.toISOString().slice(0, 10));
        cursor.setUTCDate(cursor.getUTCDate() + 1);

    }

    return days.slice(-7);

}

function formatProgressDay(date, style = "short") {

    return new Intl.DateTimeFormat(undefined, {
        timeZone: "America/New_York",
        weekday: style === "narrow" ? "narrow" : "short",
        month: "short",
        day: "numeric"
    }).format(new Date(`${date}T12:00:00Z`));

}

function formatProgressDayInitial(date) {

    return new Intl.DateTimeFormat(undefined, {
        timeZone: "America/New_York",
        weekday: "narrow"
    }).format(new Date(`${date}T12:00:00Z`));

}

function formatPactTimeRemaining(challenge) {

    const endsAt = challenge.endsAt ? new Date(challenge.endsAt) : null;
    const milliseconds = endsAt ? endsAt.getTime() - Date.now() : 0;

    if (!Number.isFinite(milliseconds) || milliseconds <= 0) return "Deadline reached";

    const hours = Math.ceil(milliseconds / (60 * 60 * 1000));
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;

    if (days > 0) return `${days}d ${remainingHours}h remaining`;
    return `${Math.max(hours, 1)}h remaining`;

}

function getRaceParticipants(challenge) {

    return (challenge.progress || []).map(participant => ({
        ...participant,
        profile: (challenge.participantDetails || []).find(detail => detail.userId === participant.userId) || null,
        workoutDays: challenge.workoutDays?.[participant.userId] || []
    }));

}

function scanProgressRunnerFrame(canvas) {

    const { width, height } = canvas;
    const pixels = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, width, height).data;
    let left = width, top = height, right = -1, bottom = -1;

    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const alpha = pixels[(y * width + x) * 4 + 3];
            if (alpha <= 12) continue;
            left = Math.min(left, x);
            top = Math.min(top, y);
            right = Math.max(right, x);
            bottom = Math.max(bottom, y);
        }
    }

    return {
        left,
        top,
        right,
        bottom,
        width: Math.max(0, right - left + 1),
        height: Math.max(0, bottom - top + 1),
        groundGap: Math.max(0, height - 1 - bottom)
    };

}

function medianProgressValue(values) {

    const sorted = [...values].sort((first, second) => first - second);
    return sorted[Math.floor(sorted.length / 2)] || 0;

}

function loadProgressRunnerSprite(userId) {

    const source = PROGRESS_RUNNER_ASSETS_BY_ID[userId];
    if (!source) return Promise.resolve(null);
    if (progressRunnerSprites.has(userId)) return Promise.resolve(progressRunnerSprites.get(userId));
    if (progressRunnerLoads.has(userId)) return progressRunnerLoads.get(userId);

    const load = new Promise(resolve => {
        const image = new Image();
        image.onload = () => {
            const frames = [];

            for (let row = 0; row < 3; row += 1) {
                for (let column = 0; column < 3; column += 1) {
                    const left = Math.round(column * image.naturalWidth / 3);
                    const right = Math.round((column + 1) * image.naturalWidth / 3);
                    const top = Math.round(row * image.naturalHeight / 3);
                    const bottom = Math.round((row + 1) * image.naturalHeight / 3);
                    const frame = document.createElement("canvas");

                    frame.width = right - left;
                    frame.height = bottom - top;
                    frame.getContext("2d").drawImage(image, left, top, frame.width, frame.height, 0, 0, frame.width, frame.height);
                    frames.push({ canvas: frame, bounds: scanProgressRunnerFrame(frame) });
                }
            }

            const sprite = {
                frames,
                maxHeight: Math.max(...frames.map(frame => frame.bounds.height)),
                referenceGap: medianProgressValue(frames.map(frame => frame.bounds.groundGap))
            };

            progressRunnerSprites.set(userId, sprite);
            resolve(sprite);
        };
        image.onerror = () => resolve(null);
        image.src = source;
    });

    progressRunnerLoads.set(userId, load);
    return load;

}

function drawProgressRunner(canvas, sprite, frameIndex = 0) {

    if (!canvas || !sprite) return;
    const context = canvas.getContext("2d");
    const frame = sprite.frames[frameIndex] || sprite.frames[0];
    const { bounds } = frame;
    const scale = Math.min((canvas.width * .76) / sprite.maxHeight, (canvas.height * .84) / sprite.maxHeight);
    const width = bounds.width * scale;
    const height = bounds.height * scale;
    const bounce = Math.max(-5, Math.min(5, (sprite.referenceGap - bounds.groundGap) * scale));
    const baseline = canvas.height * .9 + bounce;

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(
        frame.canvas,
        bounds.left,
        bounds.top,
        bounds.width,
        bounds.height,
        (canvas.width - width) / 2,
        baseline - height,
        width,
        height
    );

}

function createProgressRunnerCanvas(userId, className) {

    const canvas = document.createElement("canvas");

    const isSceneRunner = className === "progress-scene-runner";

    canvas.className = className;
    canvas.width = isSceneRunner ? 296 : 64;
    canvas.height = isSceneRunner ? 368 : 64;
    canvas.setAttribute("aria-hidden", "true");
    loadProgressRunnerSprite(userId).then(sprite => {

        if (!sprite || !canvas.isConnected) return;
        drawProgressRunner(canvas, sprite, 0);

    });
    return canvas;

}

function animateProgressRunner(canvas, userId, duration = 2400) {

    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    loadProgressRunnerSprite(userId).then(sprite => {

        if (!sprite || !canvas.isConnected) return;
        const startedAt = performance.now();
        let frameId = null;

        const tick = now => {

            if (frameId) progressRunnerAnimationFrames.delete(frameId);

            if (!canvas.isConnected || document.visibilityState === "hidden") {
                return;
            }

            const elapsed = now - startedAt;
            drawProgressRunner(canvas, sprite, 1 + Math.floor(elapsed / 100) % 8);
            if (elapsed < duration) {
                frameId = requestAnimationFrame(tick);
                progressRunnerAnimationFrames.add(frameId);
                return;
            }

            drawProgressRunner(canvas, sprite, 0);
            if (frameId) progressRunnerAnimationFrames.delete(frameId);

        };

        frameId = requestAnimationFrame(tick);
        progressRunnerAnimationFrames.add(frameId);

    });

}

function stopProgressRunnerAnimations() {

    progressRunnerAnimationFrames.forEach(frameId => cancelAnimationFrame(frameId));
    progressRunnerAnimationFrames.clear();

}

function createRaceAvatar(participant, lane) {

    const avatar = document.createElement("span");

    avatar.className = `progress-race-avatar lane-${lane}`;
    avatar.setAttribute("aria-label", participant.displayName || "GymPact athlete");
    avatar.appendChild(createProgressRunnerCanvas(participant.userId, "progress-road-runner"));
    return avatar;

}

function requirementTotal(participant, type) {

    const requirement = participant.requirements?.find(item => (item.progressKey || item.type) === type || item.type === type);

    return {
        completed: Math.max(0, Number(requirement?.rawCompleted ?? requirement?.completed ?? 0)),
        target: Math.max(0, Number(requirement?.targetAmount ?? 0))
    };

}

function requirementCopy(type, count) {

    const unit = type === "steps" ? "steps" : type === "hiit" ? "HIIT session" : "workout";

    if (type === "steps") return unit;
    return `${unit}${count === 1 ? "" : "s"}`;

}

async function openCustomRequirementEntries(requirement, challenge) {
    const token = sessionStorage.getItem("gymPactSessionToken");
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");
    if (!token || !athleteId || !requirement?.id || !challenge?.id) return;
    const escapeMarkup = value => String(value || "").replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[character]));
    const existing = document.getElementById("custom-requirement-entries"); existing?.remove();
    const modal = document.createElement("div");
    modal.id = "custom-requirement-entries"; modal.className = "modal"; modal.style.display = "flex";
    modal.innerHTML = `<div class="modal-content custom-requirement-modal"><button class="custom-requirement-close" type="button" aria-label="Close">×</button><h2>${escapeMarkup(requirement.customName || "Custom goal")}</h2><p class="custom-requirement-target">${Number(requirement.rawCompleted ?? requirement.completed ?? 0).toLocaleString()} / ${Number(requirement.targetAmount || 0).toLocaleString()} ${escapeMarkup(requirement.unit || "")}</p><form><label>Date<input name="date" type="date" required></label><label>Amount (${escapeMarkup(requirement.unit || "")})<input name="amount" type="number" min="0.01" step="any" inputmode="decimal" required></label><label>Note <span>(optional)</span><textarea name="note" rows="2" maxlength="1000"></textarea></label><div class="custom-requirement-actions"><button type="submit" data-action="add">Add amount</button><button type="button" data-action="replace">Set day total</button></div><p class="custom-requirement-help">Add amount keeps each entry. Set day total replaces every entry for that date.</p><p class="custom-requirement-error" role="alert" aria-live="polite"></p></form><section class="custom-requirement-history"><h3>Entries</h3><div></div></section></div>`;
    document.body.appendChild(modal);
    const content = modal.querySelector(".modal-content"); const form = modal.querySelector("form"); const error = modal.querySelector(".custom-requirement-error"); const list = modal.querySelector(".custom-requirement-history > div");
    const date = form.elements.date; const amount = form.elements.amount; const note = form.elements.note;
    const now = getCalendarDayInGymPactTimeZone(); date.min = challenge.startDate; date.max = challenge.endDate < now ? challenge.endDate : now; date.value = date.max;
    let entries = [];
    const request = async payload => { const { data, error: invokeError } = await GymPactSupabase.getClient().functions.invoke("weekly-custom-entries", { body: { sessionToken: token, userId: athleteId, pactId: challenge.id, requirementId: requirement.id, dataEnvironment: "production", ...payload } }); if (invokeError || data?.error) throw invokeError || new Error(data.error); return data; };
    const renderEntries = () => { list.replaceChildren(); if (!entries.length) { const empty = document.createElement("p"); empty.textContent = "No entries yet."; list.appendChild(empty); return; } entries.forEach(entry => { const row = document.createElement("div"); row.className = "custom-requirement-entry"; const copy = document.createElement("span"); copy.textContent = `${entry.local_date} · ${Number(entry.amount).toLocaleString()} ${requirement.unit}${entry.note ? ` — ${entry.note}` : ""}`; const edit = document.createElement("button"); edit.type = "button"; edit.textContent = "Edit"; edit.addEventListener("click", () => { date.value = entry.local_date; amount.value = entry.amount; note.value = entry.note || ""; form.dataset.entryId = entry.id; form.querySelector('[data-action="add"]').textContent = "Save entry"; }); const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "Delete"; remove.addEventListener("click", async () => { try { const data = await request({ action: "delete", entryId: entry.id }); entries = data.entries || []; renderEntries(); await loadCurrentChallenge({ preserveOnError: true }); } catch (requestError) { error.textContent = requestError.message || "We couldn’t delete that entry."; } }); row.append(copy, edit, remove); list.appendChild(row); }); };
    try { const data = await request({ action: "list" }); entries = data.entries || []; renderEntries(); } catch (requestError) { error.textContent = requestError.message || "We couldn’t load entries."; }
    const save = async action => { error.textContent = ""; const mode = form.dataset.entryId ? "update" : action; try { const data = await request({ action: mode, entryId: form.dataset.entryId, localDate: date.value, amount: amount.value, note: note.value }); entries = data.entries || []; delete form.dataset.entryId; amount.value = ""; note.value = ""; form.querySelector('[data-action="add"]').textContent = "Add amount"; renderEntries(); await loadCurrentChallenge({ preserveOnError: true }); } catch (requestError) { error.textContent = requestError.message || "We couldn’t save that entry."; } };
    form.addEventListener("submit", event => { event.preventDefault(); save("add"); }); content.querySelector('[data-action="replace"]').addEventListener("click", () => save("replace-day")); content.querySelector(".custom-requirement-close").addEventListener("click", () => modal.remove()); modal.addEventListener("click", event => { if (event.target === modal) modal.remove(); });
}

function createProgressScene({ idle = false, userId = null } = {}) {

    const scene = document.createElement("div");

    scene.className = `progress-scene${idle ? " is-idle" : ""}`;
    scene.setAttribute("aria-hidden", "true");
    scene.innerHTML = `
        <svg viewBox="0 0 360 360" preserveAspectRatio="none">
            <defs><linearGradient id="progress-sky" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#10251e"/><stop offset="1" stop-color="#0a1110"/></linearGradient></defs>
            <rect width="360" height="360" fill="url(#progress-sky)"/>
            <path d="M0 190c45-28 79-20 116-3 43-42 88-36 126-11 44-27 76-20 118 1v183H0z" fill="#102e22" opacity=".86"/>
            <path d="M0 226c58-8 99-2 138 15 41-20 98-23 150-2 27-4 50-2 72 5v116H0z" fill="#17201e"/>
            <rect y="286" width="360" height="17" fill="#3b4b43"/>
            <rect y="303" width="360" height="57" fill="#293632"/>
        </svg>
        <span class="progress-scene-runner-slot"></span>`;

    if (userId) scene.querySelector(".progress-scene-runner-slot").appendChild(createProgressRunnerCanvas(userId, "progress-scene-runner"));

    return scene;

}

function createProgressRoad({ empty = false } = {}) {

    const area = document.createElement("section");
    const labels = document.createElement("div");
    const road = document.createElement("div");

    area.className = "progress-road-area";
    labels.className = "progress-road-labels";
    labels.innerHTML = "<span>Start</span><span>Finish</span>";
    road.className = `progress-road${empty ? " is-empty" : ""}`;
    road.innerHTML = '<span class="progress-road-dashes" aria-hidden="true"></span>';
    area.append(labels, road);

    return { area, road };

}

function progressRaceStateKey(challenge, viewerId) {

    return `${PROGRESS_RACE_STATE_PREFIX}${viewerId}:${challenge.id}`;

}

function readProgressRaceState(challenge, viewerId) {

    try {

        return JSON.parse(sessionStorage.getItem(progressRaceStateKey(challenge, viewerId)) || "null") || { requirements: {}, initialized: false };

    } catch {

        return { requirements: {}, initialized: false };

    }

}

function getProgressRaceMotion(challenge, viewerId, requirementType, participants, sceneParticipantId = null) {

    const state = readProgressRaceState(challenge, viewerId);
    const next = Object.fromEntries(participants.map(participant => {

        const total = requirementTotal(participant, requirementType);
        const position = total.target > 0 ? Math.min(1, Math.max(0, total.completed / total.target)) : 0;
        return [participant.userId, position];

    }));
    const previous = state.requirements?.[requirementType];
    const motion = {};

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {

        // Each requirement earns its own first-view entrance. This lets Steps and
        // HIIT race to their actual positions too, without replaying on every tab switch.
        if (!previous) {

            Object.entries(next).forEach(([userId, position]) => {

                if (position > 0) motion[userId] = { from: 0, to: position };

            });

        } else if (previous) {

            Object.entries(next).forEach(([userId, position]) => {

                const prior = Number(previous[userId] ?? position);
                if (position > prior) motion[userId] = { from: prior, to: position };

            });

        }

    }

    const sceneViews = state.sceneViews?.[requirementType] || {};
    const scenePosition = sceneParticipantId ? Number(next[sceneParticipantId] || 0) : 0;
    const sceneMotion = Boolean(
        sceneParticipantId && scenePosition > 0 &&
        (!sceneViews[sceneParticipantId] || motion[sceneParticipantId])
    );
    const nextState = {
        initialized: true,
        requirements: { ...(state.requirements || {}), [requirementType]: next },
        sceneViews: {
            ...(state.sceneViews || {}),
            [requirementType]: { ...sceneViews, ...(sceneParticipantId ? { [sceneParticipantId]: true } : {}) }
        }
    };

    sessionStorage.setItem(progressRaceStateKey(challenge, viewerId), JSON.stringify(nextState));
    return { next, motion, sceneMotion };

}

function positionToRoadPercent(position) {

    return 8 + Math.min(1, Math.max(0, position)) * 84;

}

function startProgressRaceMotion({ motion, roadAvatars, sceneRunner, viewerId, sceneMotion = false }) {

    const movingIds = Object.keys(motion);
    if ((!movingIds.length && !sceneMotion) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    requestAnimationFrame(() => requestAnimationFrame(() => {

        roadAvatars.forEach(({ participant, avatar }) => {

            const movement = motion[participant.userId];
            if (!movement) return;
            avatar.classList.add("is-racing");
            avatar.style.setProperty("--race-position", `${positionToRoadPercent(movement.to)}%`);
            animateProgressRunner(avatar.querySelector("canvas"), participant.userId);

        });

        if (sceneMotion) animateProgressRunner(sceneRunner, viewerId);

    }));

}

function renderProgressRace() {

    if (!progressRaceContainer) return;

    progressRaceContainer.innerHTML = "";

    if (currentChallengeLoadError) {

        progressRaceContainer.innerHTML = '<section class="progress-race-empty"><h3>Progress is unavailable</h3><p>We couldn’t load the active weekly Pact.</p></section>';
        const retry = document.createElement("button");
        retry.type = "button";
        retry.textContent = "Retry";
        retry.addEventListener("click", () => loadCurrentChallenge());
        progressRaceContainer.querySelector(".progress-race-empty").appendChild(retry);
        return;

    }

    const challenge = currentChallenge?.status === "active" ? currentChallenge : null;
    if (challenge) {

        const heading = document.createElement("header");
        const dateLine = document.createElement("p");
        const timeRemaining = document.createElement("span");

        heading.className = "progress-race-heading";
        dateLine.textContent = `${formatChallengeDate(challenge.startDate)} → ${formatChallengeDate(challenge.endDate)}`;
        timeRemaining.textContent = formatPactTimeRemaining(challenge);
        heading.append(dateLine, timeRemaining);
        progressRaceContainer.appendChild(heading);

    }

    const participants = challenge ? getRaceParticipants(challenge) : [];
    const viewerId = sessionStorage.getItem("gymPactSelectedAthleteId");
    const viewer = participants.find(participant => participant.userId === viewerId) || participants[0] || null;
    const stripParticipant = participants.find(participant => participant.userId === progressDayParticipantId) || viewer || participants[0] || null;

    if (challenge && !progressDayParticipantId && stripParticipant) progressDayParticipantId = stripParticipant.userId;

    // The participant switch controls the complete individual view: workout days,
    // headline totals, and the large scene runner. The road remains shared.
    const selectedParticipant = stripParticipant;

    if (challenge?.requirements?.length && !challenge.requirements.some(requirement => (requirement.progressKey || requirement.type) === progressSelectedRequirementType)) {
        progressSelectedRequirementType = challenge.requirements[0].progressKey || challenge.requirements[0].type;
    }
    const selectedStripRequirement = selectedParticipant?.requirements?.find(requirement => (requirement.progressKey || requirement.type) === progressSelectedRequirementType) || null;
    const showingStepsStrip = selectedStripRequirement?.type === "steps";
    if (showingStepsStrip && pactStepBreakdownPactId !== challenge?.id) {
        pactStepBreakdown = null;
        loadPactStepBreakdown(challenge);
    }

    const days = challenge ? addProgressDays(challenge.startDate, challenge.endDate) : Array.from({ length: 7 }, (_, index) => {

        const date = new Date();
        date.setDate(date.getDate() + index);
        return date.toISOString().slice(0, 10);

    });
    const strip = document.createElement("section");
    const stripHeader = document.createElement("div");
    const switcher = document.createElement("div");
    const dayButtons = document.createElement("div");
    const summary = document.createElement("div");

    strip.className = `progress-week-strip${challenge ? "" : " is-empty"}`;
    stripHeader.className = "progress-week-strip-header";
    switcher.className = "progress-person-switch";
    dayButtons.className = showingStepsStrip ? "progress-step-buttons" : "progress-day-buttons";
    dayButtons.setAttribute("aria-label", showingStepsStrip ? "Daily Steps" : "Workout days");
    summary.className = "progress-day-summary";
    summary.setAttribute("role", "status");

    participants.forEach(participant => {

        const button = document.createElement("button");

        button.type = "button";
        button.textContent = participant.userId === viewerId ? "You" : participant.displayName;
        button.classList.toggle("is-active", participant.userId === stripParticipant?.userId);
        button.setAttribute("aria-pressed", String(participant.userId === stripParticipant?.userId));
        button.addEventListener("click", () => {

            progressDayParticipantId = participant.userId;
            progressSelectedDay = null;
            renderProgressRace();

        });
        switcher.appendChild(button);

    });

    if (showingStepsStrip) {
        dayButtons.appendChild(createPactStepsStrip(stripParticipant, selectedStripRequirement, challenge, { placement: "week" }));
    } else days.forEach(date => {

        const button = document.createElement("button");
        const initial = document.createElement("span");
        const ring = document.createElement("span");
        const today = getCalendarDayInGymPactTimeZone() === date;
        const future = date > getCalendarDayInGymPactTimeZone();
        const workouts = stripParticipant?.workoutDays?.filter(workout => workout.date === date) || [];

        button.type = "button";
        button.className = "progress-day";
        button.classList.toggle("is-complete", workouts.length > 0);
        button.classList.toggle("is-today", today);
        button.classList.toggle("is-future", future);
        button.classList.toggle("is-selected", progressSelectedDay === date);
        button.disabled = !challenge;
        button.setAttribute("aria-label", `${formatProgressDay(date)}: ${workouts.length ? `${workouts.length} qualifying workout${workouts.length === 1 ? "" : "s"}` : "No qualifying workouts"}`);
        initial.textContent = formatProgressDayInitial(date);
        ring.setAttribute("aria-hidden", "true");
        button.append(initial, ring);
        button.addEventListener("click", () => {

            progressSelectedDay = date;
            renderProgressRace();

        });
        dayButtons.appendChild(button);

    });

    if (!showingStepsStrip && challenge && progressSelectedDay) {

        const workouts = stripParticipant?.workoutDays?.filter(workout => workout.date === progressSelectedDay) || [];
        const label = stripParticipant?.userId === viewerId ? "You" : stripParticipant?.displayName || "Your partner";

        summary.innerHTML = "";
        const title = document.createElement("strong");
        title.textContent = `${label} · ${formatProgressDay(progressSelectedDay)}`;
        const text = document.createElement("p");
        text.textContent = workouts.length
            ? workouts.map(workout => workout.activityName).join(" · ")
            : "No qualifying workout recorded for this day.";
        summary.append(title, text);

    }

    stripHeader.append(switcher);
    strip.append(stripHeader, dayButtons);
    if (!showingStepsStrip && challenge && progressSelectedDay) strip.appendChild(summary);
    progressRaceContainer.appendChild(strip);

    if (!challenge || !viewer || !challenge.requirements?.length) {

        const copy = document.createElement("div");
        const title = document.createElement("h3");
        const action = document.createElement("button");
        const { area: roadArea } = createProgressRoad({ empty: true });

        copy.className = "progress-race-empty-copy progress-race-idle-copy";
        title.textContent = "No active weekly Pact";
        action.type = "button";
        action.textContent = "+ Create Pact";
        action.addEventListener("click", startWeeklyPact);
        copy.append(title, action);
        progressRaceContainer.append(createProgressScene({ idle: true, userId: viewerId }), copy, roadArea);
        return;

    }

    const selectedType = progressSelectedRequirementType;
    const selector = document.createElement("div");
    const summaryCard = document.createElement("section");
    const value = requirementTotal(selectedParticipant, selectedType);
    const remaining = Math.max(0, value.target - value.completed);

    selector.className = "progress-goal-selector";
    selector.setAttribute("role", "tablist");
    challenge.requirements.forEach(requirement => {

        const button = document.createElement("button");

        button.type = "button";
        button.setAttribute("role", "tab");
        const requirementKey = requirement.progressKey || requirement.type;
        button.setAttribute("aria-selected", String(requirementKey === selectedType));
        button.classList.toggle("is-active", requirementKey === selectedType);
        const icon = document.createElement("img");
        const iconPath = getRequirementIconPath(requirement.type);
        icon.src = iconPath;
        icon.alt = "";
        if (iconPath) button.append(icon);
        button.append(document.createTextNode(getRequirementText(requirement)));
        button.addEventListener("click", () => {

            progressSelectedRequirementType = requirementKey;
            renderProgressRace();

        });
        selector.appendChild(button);

    });
    progressRaceContainer.appendChild(selector);

    summaryCard.className = "progress-goal-summary";
    summaryCard.innerHTML = `<p>${selectedStripRequirement ? getRequirementText(selectedStripRequirement) : "Requirement"}</p><strong>${value.completed.toLocaleString()} / ${value.target.toLocaleString()}${selectedStripRequirement?.unit ? ` ${selectedStripRequirement.unit}` : ""}</strong><span>${remaining === 0 ? "Goal complete." : `${remaining.toLocaleString()} ${selectedStripRequirement?.unit || requirementCopy(selectedStripRequirement?.type || selectedType, remaining)} to the finish.`}</span>`;
    progressRaceContainer.appendChild(summaryCard);
    // Once a goal drops off Today, keep its existing entries reachable for corrections.
    if (selectedStripRequirement?.type === "custom" && selectedParticipant?.userId === viewerId && remaining === 0) {
        const manage = document.createElement("button");
        manage.type = "button"; manage.className = "progress-custom-log"; manage.textContent = "Manage entries";
        manage.addEventListener("click", () => openCustomRequirementEntries(selectedStripRequirement, challenge));
        progressRaceContainer.appendChild(manage);
    }

    const race = getProgressRaceMotion(challenge, viewerId, selectedType, participants, selectedParticipant.userId);
    const { area: roadArea, road } = createProgressRoad();
    const roadAvatars = [];

    participants.forEach((participant, index) => {

        const total = requirementTotal(participant, selectedType);
        const position = race.next[participant.userId] || 0;
        const avatar = createRaceAvatar(participant, index % 2);
        const movement = race.motion[participant.userId];

        // Keep the whole avatar inside the rounded road at both endpoints.
        avatar.style.setProperty("--race-position", `${positionToRoadPercent(movement?.from ?? position)}%`);
        road.appendChild(avatar);
        roadAvatars.push({ participant, avatar });

    });

    const scene = createProgressScene({ userId: selectedParticipant.userId });
    const sceneRunner = scene.querySelector("canvas");

    progressRaceContainer.append(scene, roadArea);
    startProgressRaceMotion({
        motion: race.motion,
        roadAvatars,
        sceneRunner,
        viewerId: selectedParticipant.userId,
        sceneMotion: race.sceneMotion
    });

}


function renderCurrentChallenge(challenge) {

    currentChallengeContainer.innerHTML = "";
    currentChallengeContainer.classList.remove("home-cycle-empty", "home-cycle-compact", "home-empty-pact-host", "home-weekly-pact-host", "home-weekly-renewal-host", "home-weekly-request-host");


    if (!challenge) {

        renderNextWeekPactCard();
        if (activeDashboardTab === "progress") renderProgressRace();

        return;

    }

    if (challenge.status === "active" && Array.isArray(challenge.progress)) {

        currentChallengeContainer.classList.add("home-weekly-pact-host");
        currentChallengeContainer.appendChild(renderHomeWeeklyPactCard(challenge));
        celebratePactCompletion(challenge);
        if (pactProgressDetailsOpen) renderPactProgressDetails(challenge);
        if (activeDashboardTab === "progress") renderProgressRace();
        return;

    }


    if (challenge.status === "pending" && challenge.timeframe === "week" && !isChallengeCreator(challenge)) {
        currentChallengeContainer.classList.add("home-weekly-request-host");
        currentChallengeContainer.appendChild(window.GymPactWeeklyRequest.create(challenge, sessionStorage.getItem("gymPactSelectedAthleteId"), {
            onAccept: card => respondToPendingChallenge("accept-pact", card),
            onDecline: card => respondToPendingChallenge("decline-pact", card)
        }));
        if (activeDashboardTab === "progress") renderProgressRace();
        return;
    }

    const pactMeta = document.createElement("div");
    const timePeriod = document.createElement("p");

    pactMeta.classList.add("pact-card-meta");
    timePeriod.classList.add("challenge-period", "pact-card-period");
    timePeriod.textContent = `${formatChallengeDate(challenge.startDate)} → ${formatChallengeDate(challenge.endDate)}`;
    pactMeta.append(createChallengeStatusPill(challenge.status), timePeriod);
    currentChallengeContainer.appendChild(pactMeta);

    if (challenge.status === "pending" && Array.isArray(challenge.requirements)) {

        const requirements = document.createElement("div");
        const requirementsTitle = document.createElement("h4");

        requirements.classList.add("challenge-progress", "pact-requirements-preview");
        requirementsTitle.classList.add("challenge-progress-title");
        requirementsTitle.textContent = "Pact requirements";
        requirements.appendChild(requirementsTitle);
        sortRequirementsForDisplay(challenge.requirements).forEach(requirement => {
            appendRequirementTarget(requirements, requirement, challenge.timeframe);
        });
        currentChallengeContainer.appendChild(requirements);

    }

    appendChallengeDetail(
        currentChallengeContainer,
        "Wager",
        `${challenge.wagerType === "reward" ? "Reward" : "Punishment"}: ${challenge.wagerDescription}`
    );

    if (challenge.status !== "active") {

        appendChallengeDetail(
            currentChallengeContainer,
            "Pact status",
            getChallengeStatusText(challenge.status, challenge)
        );

    }

    if (challenge.status === "pending" && !isChallengeCreator(challenge)) {

        appendPendingChallengeActions(currentChallengeContainer);

    }

    if (activeDashboardTab === "progress") renderProgressRace();

}

function focusHomeTodayRow(key) {
    Array.from(homeTodayList.querySelectorAll(".home-todo")).find(button => button.dataset.todayKey === key)?.focus({ preventScroll: true });
}

function closeHomeTodayPopup({ returnFocus = false } = {}) {
    const key = homeTodayPopup;
    clearTimeout(homeTodayDismissTimer);
    homeTodayPopup = null;
    renderHomeToday();
    if (returnFocus && key) focusHomeTodayRow(key);
}

function scheduleHomeTodayDismissal() {
    homeTodayDismissTimer = setTimeout(() => {
        const popup = homeTodayList.querySelector(".home-todo-popup");
        if (popup?.contains(document.activeElement) || popup?.matches(":hover")) scheduleHomeTodayDismissal();
        else closeHomeTodayPopup({ returnFocus: homeTodayList.contains(document.activeElement) });
    }, 6000);
}

function renderHomeToday() {
    if (!homeTodaySection || !homeTodayList) return;
    // Do not briefly present an incomplete daily list while the current pact
    // request is in flight. It is better to reveal the finished list once
    // than to show Today without its authoritative Steps item.
    if (!currentChallengeLoaded) {
        homeTodaySection.hidden = true;
        return;
    }
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");
    const today = getCalendarDayInGymPactTimeZone(); const tasks = [];
    // A proposal is visible for review but does not create daily obligations.
    // Every Today suggestion is derived from an active pact only.
    const activeWeekly = currentChallenge?.status === "active" ? currentChallenge : null;
    const ownWeekly = activeWeekly?.progress?.find(person => person.userId === athleteId);
    const workouts = ownWeekly?.requirements?.find(item => item.type === "workouts");
    const workoutToday = (activeWeekly?.workoutDays?.[athleteId] || []).some(item => item.date === today);
    if (workouts && Number(workouts.completed) < Number(workouts.targetAmount)) tasks.push({ key: "workout", label: "Fit in a workout", done: workoutToday, open: workoutToday ? "Workout logged" : "Log a workout to check this off", actionLabel: "Log workout", action: () => { workoutModal.style.display = "flex"; closeModalButton.focus(); } });
    const ownMonth = monthlyPact?.status === "active" && monthlyPact.commitments?.find(item => item.userId === athleteId);
    const checkinToday = Boolean(ownMonth && monthlyPact.checkins?.some(item => item.userId === athleteId && item.date === today));
    if (ownMonth && (!ownMonth.completedAt || getCalendarDayInGymPactTimeZone(ownMonth.completedAt) === today)) tasks.push({ key: "month", label: "Work toward your monthly goal", done: Boolean(ownMonth.completedAt) || checkinToday, open: Boolean(ownMonth.completedAt) || checkinToday ? "Check-in submitted" : "Add a check-in to mark this complete", actionLabel: "Add monthly check-in", action: canAddMonthlyJourneyCheckin(athleteId) ? () => { openMonthlyCheckin(today); modal("monthly-checkin-text").focus(); } : null });
    const steps = ownWeekly?.requirements?.find(item => item.type === "steps"); const stepPacing = activeWeekly?.todayStepPacing || homeTodayStepData?.pacing;
    if (steps && !stepPacing) tasks.push({ key: "steps", label: "Checking today’s steps…", done: false, loading: true, open: "Checking today’s steps…" });
    if (steps && stepPacing && Number(stepPacing.weeklyTotal) < Number(stepPacing.target)) { const remaining = Math.max(0, Number(stepPacing.suggestedSteps) - Number(stepPacing.total || 0)); tasks.push({ key: "steps", label: remaining ? `Walk ${remaining.toLocaleString()} steps` : "Today’s step pace reached", done: remaining === 0, open: remaining === 0 ? "Today’s step pace reached" : "Update step tracker", actionLabel: "Update steps", action: () => openDailyStepsForDate(today) }); }
    for (const customRequirement of ownWeekly?.requirements?.filter(item => item.type === "custom" && Number(item.rawCompleted ?? item.completed ?? 0) < Number(item.targetAmount)) || []) {
        const name = customRequirement.customName?.trim();
        const actionLabel = `Log ${name || "your goal"}`;
        tasks.push({ key: `custom-${customRequirement.id}`, label: name ? `Work towards goal of ${name}` : "Work towards your goal", done: false, open: actionLabel, actionLabel, action: () => openCustomRequirementEntries(customRequirement, activeWeekly) });
    }
    homeTodaySection.hidden = tasks.length === 0 || activeDashboardTab !== "overview" || homeMonthPactDetailOpen || pactProgressDetailsOpen;
    homeTodayCount.textContent = `${tasks.filter(task => task.done).length} of ${tasks.length}`;
    if (homeTodaySection.hidden || !tasks.some(task => task.key === homeTodayPopup && !task.loading)) {
        clearTimeout(homeTodayDismissTimer);
        homeTodayPopup = null;
    }
    const focusedRow = document.activeElement?.closest(".home-todo-row");
    const focusedKey = focusedRow?.querySelector(".home-todo")?.dataset.todayKey;
    const focusWasOnAction = document.activeElement?.matches(".home-todo-action");
    homeTodayList.replaceChildren();
    for (const task of tasks) {
        const expanded = homeTodayPopup === task.key;
        const popupId = `home-todo-${task.key}`;
        const row = document.createElement("div");
        row.className = "home-todo-row";
        const button = document.createElement("button");
        button.type = "button";
        button.disabled = Boolean(task.loading);
        button.dataset.todayKey = task.key;
        button.className = `home-todo${task.done ? " is-complete" : ""}`;
        button.setAttribute("aria-expanded", String(expanded));
        const box = document.createElement("span");
        box.className = "home-todo-box";
        box.setAttribute("aria-hidden", "true");
        box.textContent = task.done ? "✓" : "";
        const label = document.createElement("span");
        label.textContent = task.label;
        button.append(box, label);
        button.addEventListener("click", () => {
            clearTimeout(homeTodayDismissTimer);
            homeTodayPopup = expanded ? null : task.key;
            renderHomeToday();
            focusHomeTodayRow(task.key);
            if (homeTodayPopup) scheduleHomeTodayDismissal();
        });
        row.appendChild(button);
        if (expanded) {
            const popup = document.createElement("div");
            popup.className = "home-todo-popup";
            popup.id = popupId;
            const message = document.createElement("span");
            message.id = `${popupId}-message`;
            message.textContent = task.open;
            popup.appendChild(message);
            button.setAttribute("aria-controls", popupId);
            button.setAttribute("aria-describedby", message.id);
            if (!task.done && task.action) {
                const action = document.createElement("button");
                action.type = "button";
                action.className = "home-todo-action";
                action.setAttribute("aria-label", task.actionLabel);
                action.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
                action.addEventListener("click", () => {
                    closeHomeTodayPopup({ returnFocus: true });
                    task.action();
                });
                popup.appendChild(action);
            }
            row.appendChild(popup);
        }
        homeTodayList.appendChild(row);
        if (focusedKey === task.key && !homeTodaySection.hidden) {
            (focusWasOnAction && row.querySelector(".home-todo-action") || button).focus({ preventScroll: true });
        }
    }
}

async function loadHomeTodaySteps() {
    const token = sessionStorage.getItem("gymPactSessionToken");
    if (!token || currentChallenge?.status !== "active" || !currentChallenge?.id || !currentChallenge.requirements?.some(item => item.type === "steps")) { homeTodayStepData = null; renderHomeToday(); return; }
    homeTodayStepData = { loading: true };
    renderHomeToday();
    try {
        const { data, error } = await GymPactSupabase.getClient().functions.invoke("get-today-step-pace", { body: { sessionToken: token, dataEnvironment: "production" } });
        if (error || !data?.pacing || data.pacing.pactId !== currentChallenge?.id) throw error || new Error(data?.error || "Today's Steps were unavailable.");
        homeTodayStepData = { pacing: data.pacing };
    } catch (error) {
        console.warn("Unable to load today's Steps", error);
        homeTodayStepData = null;
    }
    renderHomeToday();
}


async function loadCurrentChallenge({ preserveOnError = false } = {}) {

    const sessionToken = sessionStorage.getItem("gymPactSessionToken");

    if (!sessionToken) {

        currentChallenge = null;
        weeklyPactCandidate = null;
        weeklyRenewalCandidate = null;
        weeklyRecentCustomRequirements = [];
        currentChallengeLoaded = true;
        currentChallengeLoadError = false;
        renderCurrentChallenge(currentChallenge);

        return;

    }

    const supabase = GymPactSupabase.getClient();
    const { data, error } = await supabase.functions.invoke(
        "get-current-pact",
        { body: { sessionToken } }
    );

    if (error) {

        console.error("Unable to load the current Pact.", error);

        currentChallengeLoadError = true;

        if (preserveOnError) {

            throw error;

        }

        currentChallenge = null;
        weeklyPactCandidate = null;
        weeklyRenewalCandidate = null;
        weeklyRecentCustomRequirements = [];

    } else {

        currentChallenge = data?.pact || null;
        weeklyPactCandidate = data?.weeklyCandidate || null;
        weeklyRenewalCandidate = data?.renewalCandidate || null;
        weeklyRecentCustomRequirements = data?.recentCustomRequirements || [];
        currentChallengeLoadError = false;

    }

    currentChallengeLoaded = true;
    renderCurrentChallenge(currentChallenge);
    loadHomeTodaySteps();
    renderHomeToday();

}


function setDashboardRefreshFeedback(message = "") {

    dashboardRefreshFeedback.textContent = message;
    dashboardRefreshFeedback.hidden = !message;

}


async function refreshDashboard(options = {}) {

    // A quick app switch should not replay Home's complete fetch bundle. A
    // manual refresh and saves always bypass this small resume freshness window.
    if (options?.background === true && Date.now() - lastDashboardRefreshAt < 30_000) {

        return;

    }

    if (dashboardRefreshInFlight) {

        return dashboardRefreshInFlight;

    }

    dashboardRefreshInFlight = (async () => {

        if (dashboardRefreshButton) {

            dashboardRefreshButton.disabled = true;
            dashboardRefreshButton.classList.add("is-loading");
            dashboardRefreshButton.setAttribute("aria-busy", "true");
            dashboardRefreshButton.textContent = "Refreshing";

        }
        setDashboardRefreshFeedback();

        try {

            const results = await Promise.allSettled([
                loadCurrentChallenge({ preserveOnError: true }),
                loadDashboardMetrics({ preserveOnError: true }),
                loadMonthlyPact({ preserveOnError: true })
            ]);
            const failures = results.filter(result => result.status === "rejected");
            if (failures.length === results.length) throw failures[0].reason;
            if (failures.length) console.warn("A non-critical dashboard refresh request failed.", failures);
            lastDashboardRefreshAt = Date.now();

        } catch (error) {

            console.error("Unable to refresh the dashboard.", error);
            setDashboardRefreshFeedback(
                "Couldn't refresh right now. Your current data is still shown."
            );

        } finally {

            if (dashboardRefreshButton) {

                dashboardRefreshButton.disabled = false;
                dashboardRefreshButton.classList.remove("is-loading");
                dashboardRefreshButton.removeAttribute("aria-busy");
                dashboardRefreshButton.textContent = "↻ Refresh";

            }

        }

    })();

    try {

        await dashboardRefreshInFlight;

    } finally {

        dashboardRefreshInFlight = null;

    }

}

function monthlyRequest(action, extra = {}) {
    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const userId = sessionStorage.getItem("gymPactSelectedAthleteId");
    return GymPactSupabase.getClient().functions.invoke("monthly-pacts", {
        body: { action, sessionToken, userId, ...extra }
    });
}

function formatMonthDate(date) {
    return new Intl.DateTimeFormat(undefined, { timeZone: "America/New_York", month: "short", day: "numeric" })
        .format(new Date(`${date}T12:00:00Z`));
}

function formatMonthPactCompletion(timestamp) {
    if (!timestamp) return "Completed";
    return new Intl.DateTimeFormat(undefined, {
        timeZone: "America/New_York", month: "long", day: "numeric", year: "numeric"
    }).format(new Date(timestamp));
}

function currentMonthDate() {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" })
        .formatToParts().reduce((result, part) => ({ ...result, [part.type]: part.value }), {});
}

function getMonthlyDefaultSelectedDate(pact) {
    const parts = currentMonthDate();
    const today = `${parts.year}-${parts.month}-${parts.day}`;
    const checkins = pact.checkins || [];
    const latestCheckin = [...checkins].sort((first, second) => second.date.localeCompare(first.date))[0];

    if (pact.status === "active" && today >= pact.monthStart && today <= pact.monthEnd) {
        return today;
    }

    return latestCheckin?.date || pact.monthStart;
}

function closeMonthlyCheckinPopover() {
    if (monthlyCheckinPopoverDismiss) {
        document.removeEventListener("pointerdown", monthlyCheckinPopoverDismiss, true);
        document.removeEventListener("keydown", monthlyCheckinPopoverDismiss, true);
    }
    monthlyCheckinPopoverDismiss = null;
    monthlyCheckinPopover?.remove();
    monthlyCheckinPopover = null;
}

function openMonthlyCheckinPopover(pact, date, anchor) {
    closeMonthlyCheckinPopover();

    const entries = (pact.checkins || []).filter(entry => entry.date === date);
    const popover = document.createElement("aside");
    popover.className = "monthly-checkin-popover";
    popover.setAttribute("role", "dialog");
    popover.setAttribute("aria-label", `Check-ins for ${formatMonthDate(date)}`);

    const title = document.createElement("strong");
    title.textContent = formatMonthDate(date);
    popover.appendChild(title);

    if (entries.length) {
        entries.forEach(entry => {
            const entryNode = document.createElement("div");
            entryNode.className = "monthly-checkin-popover-entry";
            const author = document.createElement("span");
            author.textContent = entry.displayName;
            const body = document.createElement("p");
            body.textContent = entry.body;
            entryNode.append(author, body);
            popover.appendChild(entryNode);
        });
    } else {
        const empty = document.createElement("p");
        empty.className = "monthly-checkin-popover-empty";
        empty.textContent = "No check-in yet.";
        popover.appendChild(empty);
    }

    const parts = currentMonthDate();
    const today = `${parts.year}-${parts.month}-${parts.day}`;
    if (pact.status === "active" && date <= today) {
        const addCheckin = document.createElement("button");
        addCheckin.type = "button";
        addCheckin.className = "monthly-checkin-popover-action";
        addCheckin.textContent = entries.length ? "+ Add another check-in" : "+ Add check-in";
        addCheckin.addEventListener("click", () => {
            closeMonthlyCheckinPopover();
            openMonthlyCheckin(date);
        });
        popover.appendChild(addCheckin);
    }

    document.body.appendChild(popover);
    const anchorRect = anchor.getBoundingClientRect();
    const width = Math.min(280, window.innerWidth - 32);
    const left = Math.max(16, Math.min(anchorRect.left + (anchorRect.width / 2) - (width / 2), window.innerWidth - width - 16));
    popover.style.width = `${width}px`;
    popover.style.left = `${left}px`;
    let top = anchorRect.bottom + 8;
    if (top + popover.offsetHeight > window.innerHeight - 16) top = Math.max(16, anchorRect.top - popover.offsetHeight - 8);
    popover.style.top = `${top}px`;

    monthlyCheckinPopover = popover;
    monthlyCheckinPopoverDismiss = event => {
        if (event.type === "keydown") {
            if (event.key === "Escape") closeMonthlyCheckinPopover();
            return;
        }
        if (!popover.contains(event.target) && !anchor.contains(event.target)) closeMonthlyCheckinPopover();
    };
    requestAnimationFrame(() => {
        if (monthlyCheckinPopover !== popover) return;
        document.addEventListener("pointerdown", monthlyCheckinPopoverDismiss, true);
        document.addEventListener("keydown", monthlyCheckinPopoverDismiss, true);
    });
}

function renderMonthlyCalendar(pact, container, { interactive = true } = {}) {
    const calendar = document.createElement("div");
    calendar.className = "monthly-calendar";
    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach(day => {
        const label = document.createElement("span"); label.className = "monthly-calendar-weekday"; label.textContent = day; calendar.appendChild(label);
    });
    const start = new Date(`${pact.monthStart}T12:00:00`);
    const days = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
    const checkinDates = new Set((pact.checkins || []).map(checkin => checkin.date));
    const parts = currentMonthDate();
    const today = `${parts.year}-${parts.month}-${parts.day}`;
    for (let index = 0; index < start.getDay(); index += 1) calendar.appendChild(document.createElement("span"));
    for (let day = 1; day <= days; day += 1) {
        const date = `${pact.monthStart.slice(0, 8)}${String(day).padStart(2, "0")}`;
        const button = document.createElement("button"); button.type = "button"; button.className = "monthly-calendar-day"; button.textContent = day;
        if (date === today) button.classList.add("is-today");
        if (checkinDates.has(date)) button.classList.add("has-checkin");
        if (interactive && date === monthlySelectedDate) button.classList.add("is-selected");
        if (!interactive || (pact.status === "active" && date > today)) button.disabled = true;
        if (interactive) {
            button.addEventListener("click", () => {
                monthlySelectedDate = date;
                calendar.querySelectorAll(".monthly-calendar-day.is-selected").forEach(dayButton => dayButton.classList.remove("is-selected"));
                button.classList.add("is-selected");
                openMonthlyCheckinPopover(pact, date, button);
            });
        }
        calendar.appendChild(button);
    }
    container.appendChild(calendar);
}

function sortMonthlyJourneyEntries(entries) {
    return [...entries].sort((left, right) => {
        const rightKey = `${right.date}|${right.createdAt || ""}|${right.id || ""}`;
        const leftKey = `${left.date}|${left.createdAt || ""}|${left.id || ""}`;
        return rightKey.localeCompare(leftKey);
    });
}

function canAddMonthlyJourneyCheckin(participantId) {
    const today = `${currentMonthDate().year}-${currentMonthDate().month}-${currentMonthDate().day}`;
    const commitment = monthlyPact?.commitments?.find(item => item.userId === participantId);
    return participantId === sessionStorage.getItem("gymPactSelectedAthleteId")
        && monthlyPact?.status === "active"
        && !commitment?.completedAt
        && today >= monthlyPact.monthStart
        && today <= monthlyPact.monthEnd;
}

function isNumericMonthlyGoal(commitment) {
    return commitment?.trackingMode === "track"
        && Number.isFinite(Number(commitment.target))
        && Number(commitment.target) > 0
        && typeof commitment.unit === "string"
        && commitment.unit.trim().length > 0;
}

function formatMonthlyProgressNumber(value) {
    return Number(value ?? 0).toLocaleString(undefined, { maximumFractionDigits: 8 });
}

function canUpdateMonthlyProgress(participantId) {
    return canAddMonthlyJourneyCheckin(participantId)
        && isNumericMonthlyGoal(monthlyPact?.commitments?.find(item => item.userId === participantId));
}

function renderHomeMonthPactDetail() {
    if (!monthlyPact || !homeMonthPactDetail || !homeMonthPactDetailOpen) return;
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");
    const commitments = monthlyPact.commitments || [];
    const own = commitments.find(item => item.userId === athleteId);
    const selected = commitments.find(item => item.userId === homeMonthPactDetailParticipantId) || own || commitments[0];
    if (!selected) return;
    homeMonthPactDetailParticipantId = selected.userId;
    homeMonthPactDetail.replaceChildren();

    const topbar = document.createElement("header"); topbar.className = "home-month-detail-topbar";
    const back = document.createElement("button"); back.type = "button"; back.className = "home-month-detail-back"; back.innerHTML = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m10 3-5 5 5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>Home'; back.addEventListener("click", closeHomeMonthPactDetail);
    const [monthName, year] = monthlyPact.monthLabel.split(/\s+(?=\d{4}$)/);
    const heading = document.createElement("h2"); heading.append(document.createTextNode(monthName || monthlyPact.monthLabel)); if (year) { const yearNode = document.createElement("span"); yearNode.textContent = ` ${year}`; heading.appendChild(yearNode); }
    topbar.append(back, heading);

    const people = document.createElement("div"); people.className = "home-month-journey-people"; people.setAttribute("role", "group"); people.setAttribute("aria-label", "Whose goal and journey");
    commitments.forEach(commitment => { const button = document.createElement("button"); button.type = "button"; button.setAttribute("aria-pressed", String(commitment.userId === selected.userId)); button.textContent = commitment.userId === athleteId ? "You" : commitment.displayName; button.addEventListener("click", () => { homeMonthPactDetailParticipantId = commitment.userId; renderHomeMonthPactDetail(); }); people.appendChild(button); });

    const goal = document.createElement("section"); goal.className = "home-month-journey-goal";
    const goalMeta = document.createElement("div"); goalMeta.className = "home-month-journey-goal-meta";
    const goalLabel = document.createElement("span"); goalLabel.textContent = selected.userId === athleteId ? "Your goal" : `${selected.displayName}’s goal`;
    const goalStatus = document.createElement("span"); goalStatus.className = `home-month-journey-goal-status${selected.completedAt ? " is-achieved" : ""}`; goalStatus.textContent = selected.completedAt ? "Achieved" : "In progress";
    const goalText = document.createElement("p"); goalText.textContent = selected.goal; goalMeta.append(goalLabel, goalStatus); goal.append(goalMeta, goalText);
    if (isNumericMonthlyGoal(selected)) {
        const reported = Number(selected.reportedProgress ?? 0);
        const target = Number(selected.target);
        const label = selected.goalType === "cumulative" ? "Progress" : "Current best";
        const progress = document.createElement("div"); progress.className = "home-month-journey-progress";
        const progressMeta = document.createElement("div"); progressMeta.className = "home-month-journey-progress-meta";
        const progressLabel = document.createElement("span"); progressLabel.textContent = label;
        const progressValue = document.createElement("strong"); progressValue.append(document.createTextNode(`${formatMonthlyProgressNumber(reported)} `)); const targetValue = document.createElement("span"); targetValue.textContent = `/ ${formatMonthlyProgressNumber(target)} ${selected.unit}`; progressValue.appendChild(targetValue);
        progressMeta.append(progressLabel, progressValue);
        const track = document.createElement("div"); track.className = "home-month-journey-progress-track"; track.setAttribute("role", "progressbar"); track.setAttribute("aria-label", `${label}: ${formatMonthlyProgressNumber(reported)} of ${formatMonthlyProgressNumber(target)} ${selected.unit}`); track.setAttribute("aria-valuemin", "0"); track.setAttribute("aria-valuemax", String(target)); track.setAttribute("aria-valuenow", String(reported));
        const fill = document.createElement("span"); fill.style.width = `${Math.max(0, Math.min(100, (reported / target) * 100))}%`; track.appendChild(fill);
        progress.append(progressMeta, track);
        if (canUpdateMonthlyProgress(selected.userId)) {
            const update = document.createElement("button"); update.type = "button"; update.className = "home-month-journey-progress-update"; update.textContent = "Update"; update.addEventListener("click", () => openMonthlyProgressUpdate(selected)); progress.appendChild(update);
        }
        goal.appendChild(progress);
    }

    const journey = document.createElement("section"); journey.className = "home-month-journey";
    const journeyHead = document.createElement("header"); const journeyTitle = document.createElement("h3"); journeyTitle.textContent = "Journey"; journeyHead.appendChild(journeyTitle);
    if (!selected.completedAt && canAddMonthlyJourneyCheckin(selected.userId)) { const add = document.createElement("button"); add.type = "button"; add.className = "home-month-journey-add"; add.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>Add check-in'; add.addEventListener("click", () => openMonthlyCheckin(getMonthlyDefaultSelectedDate(monthlyPact))); journeyHead.appendChild(add); }
    const timeline = document.createElement("ol"); timeline.className = "home-month-journey-timeline"; timeline.setAttribute("aria-label", "Monthly check-ins");
    const entries = sortMonthlyJourneyEntries((monthlyPact.checkins || []).filter(entry => entry.userId === selected.userId));
    const completionDate = selected.completedAt ? getCalendarDayInGymPactTimeZone(selected.completedAt) : null;
    const events = entries.map((entry, index) => ({ ...entry, kind: entry.entryKind === "progress" ? "progress" : "checkin", isLatest: index === 0 }));
    if (completionDate && /^\d{4}-\d{2}-\d{2}$/.test(completionDate)) events.push({ date: completionDate, createdAt: selected.completedAt, id: "goal-achieved", kind: "achievement" });
    sortMonthlyJourneyEntries(events).forEach(entry => {
        const item = document.createElement("li");
        item.className = `home-month-journey-event${entry.kind === "achievement" ? " is-achievement" : ""}${entry.isLatest && !selected.completedAt ? " is-latest" : ""}`;
        const dot = document.createElement("span"); dot.className = "home-month-journey-dot"; dot.setAttribute("aria-hidden", "true");
        if (entry.kind === "achievement") dot.textContent = "✓";
        const date = document.createElement("time"); date.dateTime = entry.date; date.textContent = formatMonthDate(entry.date);
        const text = document.createElement("p"); text.className = entry.kind === "progress" ? "home-month-journey-progress-entry" : ""; text.textContent = entry.kind === "achievement" ? "Goal achieved" : entry.body;
        item.append(dot, date, text);
        if (entry.kind === "progress" && entry.note) { const note = document.createElement("p"); note.className = "home-month-journey-entry-note"; note.textContent = entry.note; item.appendChild(note); }
        timeline.appendChild(item);
    });
    const start = document.createElement("li"); start.className = "home-month-journey-event is-start"; const startDot = document.createElement("span"); startDot.className = "home-month-journey-dot"; startDot.setAttribute("aria-hidden", "true"); const startDate = document.createElement("time"); startDate.dateTime = monthlyPact.monthStart; startDate.textContent = formatMonthDate(monthlyPact.monthStart); const startText = document.createElement("p"); startText.textContent = "Challenge started"; start.append(startDot, startDate, startText); timeline.appendChild(start);
    journey.append(journeyHead, timeline);

    const consequence = document.createElement("section"); consequence.className = "home-month-detail-consequence"; consequence.innerHTML = '<span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4m0 1c4-3 7 3 14 0v10c-7 3-10-3-14 0"/></svg></span><div><small>Shared consequence</small></div>';
    const consequenceText = document.createElement("p"); consequenceText.textContent = monthlyPact.consequence; consequence.lastElementChild.appendChild(consequenceText);
    homeMonthPactDetail.append(topbar, people, goal, journey, consequence);
}

function openHomeMonthPactDetail() {
    if (!monthlyPact || !homeMonthPactDetail || homeMonthPactDetailOpen) return;
    homeMonthPactHomeScrollTop = dashboardContent?.scrollTop || 0;
    homeMonthPactDetailOpen = true;
    homeMonthPactDetailParticipantId = sessionStorage.getItem("gymPactSelectedAthleteId");
    document.body.classList.add("is-home-pact-detail", "is-home-month-detail");
    dashboardTabContent.forEach(content => { content.hidden = true; });
    homeMonthPactDetail.hidden = false;
    renderHomeMonthPactDetail();
    dashboardContent.scrollTop = 0;
    homeMonthPactDetail.focus({ preventScroll: true });
}

function closeHomeMonthPactDetail() {
    if (!homeMonthPactDetailOpen) return;
    homeMonthPactDetailOpen = false;
    homeMonthPactDetailParticipantId = null;
    document.body.classList.remove("is-home-pact-detail");
    document.body.classList.remove("is-home-month-detail");
    homeMonthPactDetail.hidden = true;
    dashboardTabContent.forEach(content => { content.hidden = content.dataset.dashboardTabContent !== activeDashboardTab; });
    if (dashboardContent) dashboardContent.scrollTop = homeMonthPactHomeScrollTop;
    homeMonthPactContent.querySelector("button")?.focus({ preventScroll: true });
}

function renderHomeMonthPact() {

    if (!homeMonthPactContent) return;

    homeMonthPactContent.innerHTML = "";

    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");

    // Home always opens the Home-scoped pact detail for a finalized pact too.
    // Sending a completed pact to the Month tab made the card's destination
    // change after the user achieved their goal.
    if (monthlyPact && ["active", "completed", "failed"].includes(monthlyPact.status)) {

        const own = monthlyPact.commitments.find(item => item.userId === athleteId);
        if (!own) return;
        const card = document.createElement("button");
        card.type = "button";
        card.className = "home-month-shortcut";
        card.setAttribute("aria-label", "Open Monthly pact details");
        const monthName = new Intl.DateTimeFormat(undefined, { timeZone: "America/New_York", month: "long" })
            .format(new Date(`${monthlyPact.monthStart}T12:00:00Z`));
        const subline = own.completedAt
            ? '<span class="home-month-shortcut-achieved">Goal achieved</span>'
            : `<span class="home-month-shortcut-goal"><small>Goal</small><span>${own.goal}</span></span>`;
        card.innerHTML = `<span class="home-month-shortcut-date"><span class="home-month-calendar-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg></span><span><strong>${monthName}</strong>${subline}</span></span><span class="home-month-shortcut-copy">Monthly pact</span><span class="home-month-shortcut-chevron" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></span>`;
        card.addEventListener("click", openHomeMonthPactDetail);
        homeMonthPactContent.appendChild(card);
        return;

    }

    if (!monthlyPact) {
        const candidateMonth = monthlyCandidate?.candidateMonth || `${currentMonthDate().year}-${currentMonthDate().month}-01`;
        const label = monthlyCandidate?.candidateLabel || new Intl.DateTimeFormat(undefined, {
            timeZone: "America/New_York", month: "long", year: "numeric"
        }).format(new Date(`${candidateMonth}T12:00:00Z`));
        const card = createHomeEmptyPactCard({
            title: "Monthly pact",
            date: label,
            onClick: openMonthlyCreate
        });
        homeMonthPactContent.appendChild(card);
        return;
    }

    const card = document.createElement("button");
    const title = document.createElement("span");
    const meta = document.createElement("span");
    const chevron = document.createElement("span");

    card.type = "button";
    card.className = "home-month-card";
    title.className = "home-month-card-title";
    title.textContent = "Monthly pact";
    meta.className = "home-month-card-meta";
    chevron.className = "home-month-card-chevron";
    chevron.setAttribute("aria-hidden", "true");
    chevron.innerHTML = '<svg viewBox="0 0 16 16" fill="none"><path d="m6 3 5 5-5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    {

        const statusLabels = {
            active: "Active",
            pending: "Pending",
            upcoming: "Upcoming",
            completed: "Pact Complete",
            failed: "Pact Failed"
        };

        const monthName = new Intl.DateTimeFormat(undefined, {
            timeZone: "America/New_York",
            month: "long"
        }).format(new Date(`${monthlyPact.monthStart}T12:00:00Z`));
        const status = statusLabels[monthlyPact.status] || "View pact";
        meta.textContent = `${monthName} · ${status}`;
        card.setAttribute("aria-label", `View Monthly pact: ${monthName}, ${status}`);
        card.addEventListener("click", () => {
            showDashboardTab("pact");
            showPactType("monthly");
        });

    }

    card.append(title, meta, chevron);

    homeMonthPactContent.appendChild(card);

}

function renderMonthPact() {
    if (!monthPactContent) return;
    closeMonthlyCheckinPopover();
    monthPactContent.innerHTML = "";
    const card = document.createElement("article"); card.className = "month-pact-card";
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");

    const appendMonthHeader = (label, status = null) => {
        const header = document.createElement("header");
        const eyebrow = document.createElement("p");
        const title = document.createElement("h3");
        const [monthName, year] = label.split(/\s+(?=\d{4}$)/);

        header.className = "month-pact-header";
        eyebrow.className = "month-pact-kicker";
        eyebrow.textContent = "Monthly pact";
        title.className = "month-pact-title";
        title.append(document.createTextNode(monthName || label));
        if (year) {
            const yearNode = document.createElement("span");
            yearNode.textContent = year;
            title.appendChild(yearNode);
        }
        header.append(eyebrow, title);
        if (status) {
            const badge = document.createElement("span");
            badge.className = `month-pact-status-badge is-${status.toLowerCase()}`;
            badge.textContent = status;
            header.appendChild(badge);
        }
        card.appendChild(header);
    };

    if (!monthlyPact) {
        const candidateMonth = monthlyCandidate?.candidateMonth || `${currentMonthDate().year}-${currentMonthDate().month}-01`;
        const label = monthlyCandidate?.candidateLabel || new Intl.DateTimeFormat(undefined, { timeZone: "America/New_York", month: "long", year: "numeric" }).format(new Date(`${candidateMonth}T12:00:00Z`));
        const monthName = new Intl.DateTimeFormat(undefined, { timeZone: "America/New_York", month: "long" }).format(new Date(`${candidateMonth}T12:00:00Z`));

        appendMonthHeader(label);
        renderMonthlyCalendar({ monthStart: candidateMonth, checkins: [], status: "unavailable" }, card, { interactive: false });
        const create = document.createElement("button"); create.type = "button"; create.className = "month-pact-action"; create.textContent = `+ Create ${monthName} Pact`; create.addEventListener("click", openMonthlyCreate); card.appendChild(create);
        monthPactContent.appendChild(card); return;
    }
    const creator = monthlyPact.createdBy === athleteId;
    const own = monthlyPact.commitments.find(item => item.userId === athleteId);
    const pending = monthlyPact.status === "pending";
    if (monthlySelectedPactId !== monthlyPact.id) {
        monthlySelectedPactId = monthlyPact.id;
        monthlySelectedDate = getMonthlyDefaultSelectedDate(monthlyPact);
    }
    const statusLabels = { pending: "Pending", upcoming: "Upcoming", active: "Active", completed: "Complete", failed: "Failed" };
    appendMonthHeader(monthlyPact.monthLabel, statusLabels[monthlyPact.status] || monthlyPact.status);

    if (["active", "completed", "failed"].includes(monthlyPact.status)) renderMonthlyCalendar(monthlyPact, card);

    const goalSection = document.createElement("section");
    const people = document.createElement("div");
    goalSection.className = "month-pact-goals";
    people.className = "month-pact-people";
    goalSection.appendChild(people);
    const sortedCommitments = [...monthlyPact.commitments].sort((first, second) => {
        if (first.userId === athleteId) return -1;
        if (second.userId === athleteId) return 1;
        return 0;
    });
    sortedCommitments.forEach(item => {
        const person = document.createElement("div"); person.className = "month-pact-person";
        const identity = document.createElement("span");
        const content = document.createElement("div");
        const label = document.createElement("strong");
        const goal = document.createElement("span");
        identity.className = "month-pact-person-avatar";
        identity.textContent = getActivityInitials(item.displayName);
        content.className = "month-pact-person-content";
        label.textContent = item.userId === athleteId ? "Your goal" : `${item.displayName}'s goal`;
        goal.textContent = item.goal;
        goal.className = "month-pact-person-goal";
        content.append(label, goal);
        person.append(identity, content);
        if (!pending) {
            const status = document.createElement("span");
            const achieved = item.completedByDeadline ?? Boolean(item.completedAt);
            status.textContent = achieved ? "Achieved" : monthlyPact.status === "failed" ? "Failed" : "In progress";
            status.className = `month-pact-person-status ${achieved ? "month-pact-complete" : monthlyPact.status === "failed" ? "month-pact-incomplete" : ""}`;
            person.appendChild(status);
        }
        people.appendChild(person);
    });
    card.appendChild(goalSection);
    const consequence = document.createElement("div"); consequence.className = "month-pact-detail";
    consequence.innerHTML = `<h4>Shared consequence</h4><p>${monthlyPact.consequence}</p>${monthlyPact.status === "completed" ? '<span class="month-pact-complete">Avoided ✓</span>' : monthlyPact.status === "failed" ? '<span class="month-pact-incomplete">Applies</span>' : ""}`;
    card.appendChild(consequence);
    if (pending && creator) {
        const recipient = monthlyPact.participants?.find(person => person.userId === monthlyPact.recipientId)?.displayName;
        const waiting = document.createElement("p");
        waiting.className = "month-pact-copy";
        waiting.textContent = recipient ? `Waiting for ${recipient}’s response.` : "Waiting for your partner’s response.";
        card.appendChild(waiting);
    }
    if (monthlyPact.status === "pending" && !creator) { const sign = document.createElement("button"); sign.type = "button"; sign.className = "month-pact-action"; sign.textContent = "Review & sign"; sign.addEventListener("click", openMonthlySign); card.appendChild(sign); }
    if (monthlyPact.status === "active" && own && !own.completedAt) { const complete = document.createElement("button"); complete.type = "button"; complete.className = "month-pact-action"; complete.textContent = "I achieved my goal"; complete.addEventListener("click", openMonthlyCompletion); card.appendChild(complete); }
    monthPactContent.appendChild(card);
}

async function loadMonthlyPact({ preserveOnError = false } = {}) {
    if (!monthPactContent) return;
    try { const { data, error } = await monthlyRequest("get"); if (error) throw error; monthlyPact = data?.pact || null; monthlyCandidate = data || null; renderMonthPact(); renderHomeMonthPact(); renderHomeToday(); renderHomeMonthPactDetail(); }
    catch (error) { console.error("Unable to load Month Pact.", error); if (preserveOnError) throw error; monthPactContent.innerHTML = '<p class="month-pact-copy">We couldn’t load the Month Pact. Please refresh and try again.</p>'; homeMonthPactContent.innerHTML = '<p class="month-pact-copy">We couldn’t load the Month Pact. Please refresh and try again.</p>'; }
}

const modal = id => document.getElementById(id);
function setMonthlyError(id, message = "") { const element = modal(id); element.textContent = message; element.hidden = !message; }
function showMonthlyStep(detailsId, pledgeId, showPledge) { modal(detailsId).hidden = showPledge; modal(pledgeId).hidden = !showPledge; }
function monthPactDeadline(pact) { return new Date(`${pact.monthEnd}T12:00:00`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" }); }
function monthEndForStart(monthStart) { const date = new Date(`${monthStart}T12:00:00`); return new Date(date.getFullYear(), date.getMonth() + 1, 0).toISOString().slice(0, 10); }
function openMonthlyCreate() {
    if (!window.GymPactMonthlyWizard || !monthlyCandidate) return;
    const partnerName = monthlyCandidate.partner?.displayName || "Your Pact partner";
    window.GymPactMonthlyWizard.open({
        mode: "create", monthStart: monthlyCandidate.candidateMonth, monthLabel: monthlyCandidate.candidateLabel || "Upcoming month", partnerName,
        onSubmit: async values => {
            const { data, error } = await monthlyRequest("create", values);
            if (error || data?.error) throw new Error(data?.error || "We couldn’t create that Month Pact. Please try again.");
            await loadMonthlyPact();
        }
    });
}
function openMonthlySign() {
    if (!window.GymPactMonthlyWizard || !monthlyPact) return;
    const sender = monthlyPact.commitments.find(item => item.userId === monthlyPact.createdBy);
    window.GymPactMonthlyWizard.open({
        mode: "accept", monthStart: monthlyPact.monthStart, monthLabel: monthlyPact.monthLabel, partnerName: sender?.displayName || "Your partner", partnerGoal: sender?.goal || "", consequence: monthlyPact.consequence,
        onSubmit: async values => {
            const { data, error } = await monthlyRequest("sign", { pactId: monthlyPact.id, ...values });
            if (error || data?.error) throw new Error(data?.error || "We couldn’t sign that Month Pact. Please try again.");
            await loadMonthlyPact();
        }
    });
}
function openMonthlyCheckin(date) {
    monthlyCheckinDate = date;
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");
    const existing = (monthlyPact?.checkins || []).filter(entry => entry.userId === athleteId && entry.date === date && entry.entryKind !== "progress")
        .sort((left, right) => String(right.createdAt || "").localeCompare(String(left.createdAt || "")))[0];
    modal("monthly-checkin-date").textContent = `${formatMonthDate(date)} · Shared with your Pact partner`;
    modal("monthly-checkin-text").value = existing?.body || "";
    modal("save-monthly-checkin").textContent = existing ? "Save changes" : "Save check-in";
    setMonthlyError("monthly-checkin-error");
    modal("monthly-checkin-modal").style.display = "flex";
}

function openMonthlyProgressUpdate(commitment) {
    if (!canUpdateMonthlyProgress(commitment?.userId)) return;
    monthlyProgressCommitmentId = commitment.userId;
    const label = commitment.goalType === "cumulative" ? "Progress" : "Current best";
    modal("monthly-progress-title").textContent = `Update ${label.toLowerCase()}`;
    modal("monthly-progress-value-label").textContent = `${label} · ${commitment.unit}`;
    modal("monthly-progress-value").value = String(commitment.reportedProgress ?? 0);
    modal("monthly-progress-note").value = "";
    setMonthlyError("monthly-progress-error");
    modal("monthly-progress-modal").style.display = "flex";
    window.setTimeout(() => modal("monthly-progress-value").focus(), 0);
}
function openMonthlyCompletion() { modal("monthly-completion-photo").value = ""; setMonthlyError("monthly-completion-error"); modal("monthly-completion-modal").style.display = "flex"; }

modal("cancel-monthly-create").addEventListener("click", () => { modal("monthly-pact-create-modal").style.display = "none"; });
modal("next-monthly-create").addEventListener("click", () => {
    const goal = modal("monthly-goal").value.trim(), consequence = modal("monthly-consequence").value.trim();
    if (!goal || !consequence) return setMonthlyError("monthly-create-error", "Add your goal and shared consequence.");
    const deadline = monthPactDeadline({ monthEnd: monthEndForStart(monthlyCandidate.candidateMonth) });
    modal("monthly-create-pledge").textContent = `I, ${profileDisplayName}, commit to achieving ${goal} by ${deadline}.`;
    modal("monthly-create-pledge-consequence").textContent = consequence;
    showMonthlyStep("monthly-create-details-step", "monthly-create-pledge-step", true); setMonthlyError("monthly-create-pledge-error");
});
modal("back-monthly-create").addEventListener("click", () => { showMonthlyStep("monthly-create-details-step", "monthly-create-pledge-step", false); });
modal("save-monthly-create").addEventListener("click", async () => {
    const button = modal("save-monthly-create"), goal = modal("monthly-goal").value.trim(), consequence = modal("monthly-consequence").value.trim(), signature = modal("monthly-signature").value.trim();
    if (!signature) return setMonthlyError("monthly-create-pledge-error", "Add your initials to send this Pact.");
    button.disabled = true; try { const { error } = await monthlyRequest("create", { goal, consequence, signature }); if (error) throw error; modal("monthly-pact-create-modal").style.display = "none"; await loadMonthlyPact(); } catch (error) { setMonthlyError("monthly-create-error", "We couldn’t create that Month Pact. Please try again."); } finally { button.disabled = false; }
});
modal("decline-monthly-pact").addEventListener("click", async () => { const button = modal("decline-monthly-pact"); button.disabled = true; try { const { error } = await monthlyRequest("decline", { pactId: monthlyPact.id }); if (error) throw error; modal("monthly-pact-sign-modal").style.display = "none"; await loadMonthlyPact(); } catch { setMonthlyError("monthly-sign-error", "We couldn’t decline that Pact. Please try again."); } finally { button.disabled = false; } });
modal("next-monthly-sign").addEventListener("click", () => {
    const goal = modal("monthly-sign-goal").value.trim();
    if (!goal) return setMonthlyError("monthly-sign-error", "Add your individual goal.");
    modal("monthly-sign-pledge").textContent = `I, ${profileDisplayName}, commit to achieving ${goal} by ${monthPactDeadline(monthlyPact)}.`;
    modal("monthly-sign-pledge-consequence").textContent = monthlyPact.consequence;
    showMonthlyStep("monthly-sign-goal-step", "monthly-sign-pledge-step", true); setMonthlyError("monthly-sign-pledge-error");
});
modal("back-monthly-sign").addEventListener("click", () => { showMonthlyStep("monthly-sign-goal-step", "monthly-sign-pledge-step", false); });
modal("save-monthly-sign").addEventListener("click", async () => {
    const button = modal("save-monthly-sign"), goal = modal("monthly-sign-goal").value.trim(), signature = modal("monthly-signature-input").value.trim();
    if (!signature) return setMonthlyError("monthly-sign-pledge-error", "Add your initials to sign and accept.");
    button.disabled = true; try { const { error } = await monthlyRequest("sign", { pactId: monthlyPact.id, goal, signature }); if (error) throw error; modal("monthly-pact-sign-modal").style.display = "none"; await loadMonthlyPact(); } catch { setMonthlyError("monthly-sign-error", "We couldn’t sign that Pact. Please try again."); } finally { button.disabled = false; }
});
modal("cancel-monthly-checkin").addEventListener("click", () => { modal("monthly-checkin-modal").style.display = "none"; });
modal("save-monthly-checkin").addEventListener("click", async () => {
    const button = modal("save-monthly-checkin"), body = modal("monthly-checkin-text").value.trim(); if (!body) return setMonthlyError("monthly-checkin-error", "Write a short check-in first.");
    button.disabled = true; try { const { error } = await monthlyRequest("checkin", { pactId: monthlyPact.id, date: monthlyCheckinDate, body }); if (error) throw error; modal("monthly-checkin-modal").style.display = "none"; await loadMonthlyPact(); } catch { setMonthlyError("monthly-checkin-error", "We couldn’t save that check-in. Please try again."); } finally { button.disabled = false; }
});
modal("cancel-monthly-progress").addEventListener("click", () => { modal("monthly-progress-modal").style.display = "none"; monthlyProgressCommitmentId = null; });
modal("monthly-progress-form").addEventListener("submit", async event => {
    event.preventDefault();
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");
    const commitment = monthlyPact?.commitments?.find(item => item.userId === athleteId);
    const button = modal("save-monthly-progress");
    const value = Number(modal("monthly-progress-value").value);
    const note = modal("monthly-progress-note").value.trim();
    if (!commitment || monthlyProgressCommitmentId !== athleteId || !canUpdateMonthlyProgress(athleteId)) return setMonthlyError("monthly-progress-error", "This progress update is no longer available.");
    if (!Number.isFinite(value) || value < 0) return setMonthlyError("monthly-progress-error", "Enter a finite value of zero or more.");
    button.disabled = true;
    try {
        const { data, error } = await monthlyRequest("progress", { pactId: monthlyPact.id, reportedProgress: value, note });
        if (error || data?.error) throw new Error(data?.error || "We couldn’t save that progress update. Please try again.");
        modal("monthly-progress-modal").style.display = "none";
        monthlyProgressCommitmentId = null;
        await loadMonthlyPact();
    } catch (saveError) {
        setMonthlyError("monthly-progress-error", saveError?.message || "We couldn’t save that progress update. Please try again.");
    } finally { button.disabled = false; }
});
modal("cancel-monthly-completion").addEventListener("click", () => { modal("monthly-completion-modal").style.display = "none"; });
modal("save-monthly-completion").addEventListener("click", async () => {
    const button = modal("save-monthly-completion"), photo = modal("monthly-completion-photo").files[0], sessionToken = sessionStorage.getItem("gymPactSessionToken"), userId = sessionStorage.getItem("gymPactSelectedAthleteId");
    if (!photo) return setMonthlyError("monthly-completion-error", "Choose a proof photo.");
    button.disabled = true;
    try {
        const photoData = await prepareWorkoutPhoto(photo);

        if (!photoData) throw new Error("We couldn’t prepare that photo. Please choose it again.");

        const photoBlob = await fetch(photoData).then(response => response.blob());
        const form = new FormData(); form.append("sessionToken", sessionToken); form.append("pactId", monthlyPact.id); form.append("userId", userId); form.append("photo", photoBlob, "monthly-pact-proof.jpg");
        const { error } = await GymPactSupabase.getClient().functions.invoke("complete-monthly-goal", { body: form });

        if (error) {
            const details = await error.context?.json().catch(() => null);

            throw new Error(details?.error || "We couldn’t save your proof. Please try again.");
        }

        modal("monthly-completion-modal").style.display = "none";
        activityWorkoutsLoaded = false;
        activityHasMore = true;
        activityNextCursor = null;
        if (activeDashboardTab === "activity") await loadActivityWorkouts({ reset: true });
        await loadMonthlyPact();

    } catch (error) {

        console.error("Unable to save Month Pact proof.", error);
        setMonthlyError("monthly-completion-error", error.message || "We couldn’t save your proof. Please try again.");

    } finally { button.disabled = false; }
});


renderCurrentChallenge(currentChallenge);
dashboardTabs.forEach(button => {

    button.addEventListener("click", () => {

        showDashboardTab(button.id.replace("-tab", ""));

    });

});
const requestedDashboardTab = new URLSearchParams(window.location.search).get("tab");

showDashboardTab(["activity", "progress", "pact", "track"].includes(requestedDashboardTab) ? requestedDashboardTab : requestedDashboardTab === "month" ? "pact" : "overview");
if (requestedDashboardTab === "month") showPactType();
if (dashboardRefreshButton) {

    dashboardRefreshButton.addEventListener("click", refreshDashboard);

}

document.addEventListener("visibilitychange", () => {

    if (document.visibilityState === "hidden") {

        stopProgressRunnerAnimations();
        return;

    }

    if (document.visibilityState === "visible") {

        if (activeDashboardTab === "overview") refreshHomeGreeting();
        refreshDashboard({ background: true });

    }

});

window.addEventListener("focus", () => {
    if (activeDashboardTab === "overview") refreshHomeGreeting();
});

async function initializeDashboard() {

    // Legacy sessions made before athlete binding moved to the sign-in page
    // still need one safe reconciliation before their first data request.
    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const userId = sessionStorage.getItem("gymPactSelectedAthleteId");
    if (sessionToken && userId) {
        const { data, error } = await GymPactSupabase.getClient().functions.invoke(
            "select-gympact-athlete",
            { body: { sessionToken, userId } }
        );
        if (error || data?.error) {
            console.warn("Unable to confirm the selected athlete before loading the dashboard.", error || data?.error);
        }
    }

    renderProfileAvatar();
    await Promise.all([refreshDashboard(), loadProfilePhoto()]);
}

initializeDashboard();

profileMenuButton.addEventListener("click", () => {
    if (profileActionsMenu.hidden) openProfileMenu();
    else closeProfileMenu({ restoreFocus: true });
});
openProfilePageButton.addEventListener("click", openProfilePage);
openProfileHistoryButton.addEventListener("click", () => {
    window.location.href = "history.html?view=pacts";
});
closeProfilePageButton.addEventListener("click", closeProfilePage);
openProfilePhotoButton.addEventListener("click", openProfilePhotoModal);
cancelProfilePhotoButton.addEventListener("click", closeProfilePhotoModal);
saveProfilePhotoButton.addEventListener("click", saveProfilePhoto);
removeProfilePhotoButton.addEventListener("click", removeProfilePhoto);
profilePhotoModal.addEventListener("click", event => {

    if (event.target === profilePhotoModal) closeProfilePhotoModal();

});
document.addEventListener("pointerdown", event => {
    if (!profileActionsMenu.hidden && !event.target.closest(".profile-menu-wrapper")) closeProfileMenu();
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        if (!profileActionsMenu.hidden) closeProfileMenu({ restoreFocus: true });
        else if (!profilePage.hidden) closeProfilePage();
    }
});

const challengeActiveModal =
    document.getElementById("challenge-active-modal");

const cancelChallengeModal =
    document.getElementById("cancel-challenge-modal");

const openCancelChallengeModalButton =
    document.getElementById("open-cancel-challenge-modal");

const confirmCancelChallengeButton =
    document.getElementById("confirm-cancel-challenge");

const keepChallengeButton =
    document.getElementById("keep-challenge");
const newPactChoiceModal = document.getElementById("new-pact-choice-modal");
let quickActionPreviousFocus = null;

function closeQuickActionMenu({ restoreFocus = false } = {}) {

    if (!quickActionMenu || !quickActionToggle || !quickActionBackdrop) return;

    quickActionMenu.hidden = true;
    quickActionBackdrop.hidden = true;
    quickActionToggle.setAttribute("aria-expanded", "false");
    quickActionToggle.setAttribute("aria-label", "Open quick actions");

    if (restoreFocus && quickActionPreviousFocus instanceof HTMLElement) {

        quickActionPreviousFocus.focus();

    }

    quickActionPreviousFocus = null;

}

function openQuickActionMenu() {

    if (!quickActionMenu || !quickActionToggle || !quickActionBackdrop) return;

    quickActionPreviousFocus = document.activeElement;
    quickActionMenu.hidden = false;
    quickActionBackdrop.hidden = false;
    quickActionToggle.setAttribute("aria-expanded", "true");
    quickActionToggle.setAttribute("aria-label", "Close quick actions");
    quickActionMenu.querySelector("button")?.focus();

}

function toggleQuickActionMenu() {

    if (quickActionMenu?.hidden) openQuickActionMenu();
    else closeQuickActionMenu({ restoreFocus: true });

}

function closeQuickExerciseModal() {

    quickExerciseModal.style.display = "none";
    quickExerciseOptions.innerHTML = "";

}

function addQuickExerciseChoice(label, onChoose) {

    const button = document.createElement("button");

    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", onChoose);
    quickExerciseOptions.appendChild(button);

}

async function openQuickExercise() {

    closeQuickActionMenu();

    try {

        if (!exerciseTrackersLoaded) await loadExerciseTrackers({ preserveOnError: true });

        quickExerciseOptions.innerHTML = "";
        const activeTrackers = exerciseTrackers.filter(
            tracker => tracker.status === "active"
        );
        const activeTrackerNames = new Set(
            activeTrackers.map(tracker => tracker.exerciseName)
        );
        const availableTrackers = ["Pushups", "Pullups"].filter(
            exerciseName => !activeTrackerNames.has(exerciseName)
        );

        if (availableTrackers.length) {

            quickExerciseTitle.textContent = "Set up a tracker";

            availableTrackers.forEach(exerciseName => {

                addQuickExerciseChoice(`Track ${exerciseName}`, () => {

                    closeQuickExerciseModal();
                    openExerciseTargetModal(exerciseName);

                });

            });

        } else {

            quickExerciseTitle.textContent = "Update a tracker";

            activeTrackers.forEach(tracker => {

                const target = tracker.targetReps;

                addQuickExerciseChoice(`Update ${tracker.exerciseName}`, () => {

                    closeQuickExerciseModal();
                    openExerciseTargetModal(tracker.exerciseName, target, false);

                });

            });

        }

        quickExerciseModal.style.display = "flex";

    } catch (error) {

        console.error("Unable to open exercise logging.", error);
        alert("We couldn't load your trackers. Please try again.");

    }

}

async function openQuickMonthlyPact() {

    closeQuickActionMenu();
    await loadMonthlyPact();

    showDashboardTab("pact");
    showPactType("monthly");

    if (!monthlyPact) openMonthlyCreate();

}

function dismissSheet(sheet) {

    sheet.style.display = "none";
    const content = sheet.querySelector(".modal-content");

    if (content) {

        content.style.transform = "";

    }

}

function makeSheetDismissible(sheet) {

    const content = sheet.querySelector(".modal-content");
    let startY = null;

    sheet.addEventListener("click", event => {

        if (event.target === sheet) {

            dismissSheet(sheet);

        }

    });

    content.addEventListener("pointerdown", event => {

        startY = event.clientY;

    });

    content.addEventListener("pointermove", event => {

        if (startY === null) return;

        const distance = Math.max(0, event.clientY - startY);

        if (distance > 0) {

            content.style.transform = `translateY(${distance}px)`;

        }

    });

    content.addEventListener("pointerup", event => {

        if (startY !== null && event.clientY - startY > 72) {

            dismissSheet(sheet);

        } else {

            content.style.transform = "";

        }

        startY = null;

    });

    content.addEventListener("pointercancel", () => {

        startY = null;
        content.style.transform = "";

    });

}

makeSheetDismissible(newPactChoiceModal);
makeSheetDismissible(challengeActiveModal);


async function startWeeklyPact() {

    if (!currentChallengeLoaded) {

        await loadCurrentChallenge();

    }

    if (!currentChallenge) {

        await openWeeklyPactWizard();

        return;

    }

    challengeActiveModal.style.display = "flex";

}

quickActionToggle.addEventListener("click", toggleQuickActionMenu);
quickActionBackdrop.addEventListener("click", () => closeQuickActionMenu({ restoreFocus: true }));

document.querySelectorAll("[data-quick-action]").forEach(button => {

    button.addEventListener("click", async () => {

        const action = button.dataset.quickAction;

        if (action === "exercise") {

            closeQuickActionMenu();
            workoutModal.style.display = "flex";

        }
        if (action === "tracker") await openQuickExercise();
        if (action === "week-pact") {

            closeQuickActionMenu();
            await startWeeklyPact();

        }
        if (action === "month-pact") await openQuickMonthlyPact();
        if (action === "dev-view") {

            closeQuickActionMenu();
            window.location.href = "preview-layout.html?build=daily-steps-v2";

        }

    });

});

cancelQuickExerciseButton.addEventListener("click", closeQuickExerciseModal);
quickExerciseModal.addEventListener("click", event => {

    if (event.target === quickExerciseModal) closeQuickExerciseModal();

});

document.addEventListener("keydown", event => {

    if (event.key === "Escape" && !quickActionMenu.hidden) {

        event.preventDefault();
        closeQuickActionMenu({ restoreFocus: true });

    }

});

document.getElementById("choose-weekly-pact").addEventListener("click", async () => {
    newPactChoiceModal.style.display = "none";
    await startWeeklyPact();
});

document.getElementById("choose-monthly-pact").addEventListener("click", async () => {
    newPactChoiceModal.style.display = "none";
    showDashboardTab("pact");
    showPactType("monthly");
    await loadMonthlyPact();
    if (!monthlyPact) openMonthlyCreate();
});

openCancelChallengeModalButton.addEventListener("click", () => {

    challengeActiveModal.style.display = "none";
    cancelChallengeModal.style.display = "flex";

});


keepChallengeButton.addEventListener("click", () => {

    cancelChallengeModal.style.display = "none";

});


confirmCancelChallengeButton.addEventListener("click", async () => {

    const sessionToken = sessionStorage.getItem("gymPactSessionToken");

    if (!sessionToken || !currentChallenge) {

        return;

    }

    confirmCancelChallengeButton.disabled = true;

    try {

        const supabase = GymPactSupabase.getClient();
        const { error } = await supabase.functions.invoke(
            "cancel-pact",
            { body: { sessionToken, pactId: currentChallenge.id } }
        );

        if (error) {

            throw error;

        }

        cancelChallengeModal.style.display = "none";
        await loadCurrentChallenge();

    } catch (error) {

        console.error("Unable to cancel Pact.", error);
        alert("We couldn't cancel that Pact. Please try again.");

    } finally {

        confirmCancelChallengeButton.disabled = false;

    }

});

const openModalButton =
    document.getElementById("open-workout-modal");

const closeModalButton =
    document.getElementById("close-workout-modal");

const workoutModal =
    document.getElementById("workout-modal");


if (openModalButton) {

    openModalButton.addEventListener("click", () => {

        workoutModal.style.display = "flex";

    });

}

if (new URLSearchParams(window.location.search).get("action") === "workout") {

    workoutModal.style.display = "flex";

}


closeModalButton.addEventListener("click", () => {

    workoutModal.style.display = "none";

});

workoutModal.addEventListener("click", event => {

    if (event.target === workoutModal) {

        workoutModal.style.display = "none";

    }

});

const muscleChips =
    document.querySelectorAll(".muscle-chip");

const measurementRows =
    document.getElementById("measurement-rows");

const addMeasurementButton =
    document.getElementById("add-measurement");

// New workouts no longer accept Steps as a workout measurement. Existing
// historical entries remain readable/editable through their stored units.
const MEASUREMENT_UNITS = ["minutes", "reps", "sets", "miles"];

const workoutPhotoInput =
    document.getElementById("workout-photo");

const workoutPhotoPreview =
    document.getElementById("workout-photo-preview");

let selectedPhotoData = "";
let selectedPhotoDataReady = Promise.resolve("");
const MAX_PHOTO_DIMENSION = 1024;
const MAX_PHOTO_DATA_LENGTH = 500 * 1024;
const exerciseTrackingChoiceModal = document.getElementById(
    "exercise-tracking-choice-modal"
);
const exerciseTrackingChoiceTitle = document.getElementById(
    "exercise-tracking-choice-title"
);
const exerciseTargetModal = document.getElementById("exercise-target-modal");
const logExerciseSetModal = document.getElementById("log-exercise-set-modal");
const trackingExerciseName = document.getElementById("tracking-exercise-name");
const exerciseTargetTitle = document.getElementById("exercise-target-title");
const exerciseTargetLabel = document.getElementById("exercise-target-label");
const exerciseTargetReps = document.getElementById("exercise-target-reps");
const exerciseTargetError = document.getElementById("exercise-target-error");
const exerciseSetTitlePrefix = document.getElementById("exercise-set-title-prefix");
const exerciseSetName = document.getElementById("set-exercise-name");
const exerciseSetTitleSuffix = document.getElementById("exercise-set-title-suffix");
const exerciseSetLabel = document.getElementById("exercise-set-label");
const exerciseSetReps = document.getElementById("exercise-set-reps");
const exerciseSetError = document.getElementById("exercise-set-error");
const skipExerciseTrackingButton = document.getElementById("skip-exercise-tracking");
const startExerciseTrackingButton = document.getElementById("start-exercise-tracking");
const cancelExerciseTargetButton = document.getElementById("cancel-exercise-target");
const saveExerciseTargetButton = document.getElementById("save-exercise-target");
const cancelExerciseSetButton = document.getElementById("cancel-exercise-set");
const saveExerciseSetButton = document.getElementById("save-exercise-set");
let pendingTrackedExercise = null;
let targetModalResetsProgress = false;
let returnToDashboardAfterTarget = false;


function setExerciseFormError(element, message = "") {

    element.textContent = message;
    element.hidden = !message;

}


function openExerciseTrackingChoice(exerciseName) {

    pendingTrackedExercise = exerciseName;
    exerciseTrackingChoiceTitle.textContent = "Track this exercise?";
    trackingExerciseName.textContent = exerciseName;
    exerciseTrackingChoiceModal.style.display = "flex";

}


function openExerciseTargetModal(
    exerciseName,
    target = "",
    resetsProgress = false,
    returnToDashboard = false
) {

    pendingTrackedExercise = exerciseName;
    targetModalResetsProgress = resetsProgress;
    returnToDashboardAfterTarget = returnToDashboard;
    exerciseTargetTitle.textContent = target
        ? `Change ${exerciseName} target`
        : `Set ${exerciseName} target`;
    exerciseTargetLabel.textContent = "Target reps";
    exerciseTargetReps.placeholder = "e.g. 50";
    exerciseTargetReps.value = target;
    setExerciseFormError(exerciseTargetError);
    exerciseTargetModal.style.display = "flex";

    window.setTimeout(() => exerciseTargetReps.focus(), 0);

}


function openExerciseSetModal(exerciseName) {

    pendingTrackedExercise = exerciseName;
    const isDailySteps = exerciseName === "Steps";
    const dailyDate = document.getElementById("daily-step-date");
    const dailyDateLabel = document.getElementById("daily-step-date-label");

    exerciseSetName.textContent = isDailySteps ? "Steps" : exerciseName;
    exerciseSetTitlePrefix.textContent = isDailySteps ? "Update daily " : "Log ";
    exerciseSetTitleSuffix.textContent = isDailySteps ? "" : " set";
    exerciseSetLabel.textContent = isDailySteps ? "Total steps for this day" : "Reps in this set";
    exerciseSetReps.placeholder = isDailySteps ? "e.g. 10000" : "e.g. 12";
    saveExerciseSetButton.textContent = isDailySteps ? "Save daily total" : "Log set";
    dailyDate.hidden = !isDailySteps;
    dailyDateLabel.hidden = !isDailySteps;
    delete saveExerciseSetButton.dataset.confirmLegacy;
    exerciseSetReps.value = "";
    const loadVersion = ++dailyStepsLoadVersion;
    if (isDailySteps) {
        const today = getCalendarDayInGymPactTimeZone();
        const stepPact = currentChallenge?.requirements?.some(requirement => requirement.type === "steps") ? currentChallenge : activeStepPact;
        const weekStart = stepPact?.endDate ? addProgressDays(stepPact.startDate, stepPact.endDate)[0] : stepPact?.startDate;
        const activationDay = stepPact?.activeAt ? getCalendarDayInGymPactTimeZone(stepPact.activeAt) : "";
        dailyDate.min = activationDay > (weekStart || "") ? activationDay : weekStart || "";
        dailyDate.max = stepPact?.endDate && stepPact.endDate < today ? stepPact.endDate : today;
        dailyDate.value = dailyDate.max || today;
        exerciseSetReps.dataset.userEdited = "false";
        exerciseSetReps.oninput = () => { exerciseSetReps.dataset.userEdited = "true"; };
        dailyDate.onchange = () => {
            exerciseSetReps.dataset.userEdited = "false";
            loadDailyStepTotal(dailyDate.value, ++dailyStepsLoadVersion);
        };
        loadDailyStepTotal(dailyDate.value, loadVersion);
    }
    if (!isDailySteps) exerciseSetReps.value = "";
    setExerciseFormError(exerciseSetError);
    logExerciseSetModal.style.display = "flex";

    window.setTimeout(() => exerciseSetReps.focus(), 0);

}

async function loadDailyStepTotal(localDate, loadVersion = dailyStepsLoadVersion) {
    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");
    if (!sessionToken || !athleteId || !localDate) return;
    try {
        const { data, error } = await GymPactSupabase.getClient().functions.invoke("daily-steps", { body: { action: "get", sessionToken, userId: athleteId, localDate } });
        if (error || data?.error) throw error || new Error(data.error);
        if (loadVersion !== dailyStepsLoadVersion || document.getElementById("daily-step-date").value !== localDate || exerciseSetReps.dataset.userEdited === "true") return;
        exerciseSetReps.value = Number(data.total || 0);
        setExerciseFormError(exerciseSetError);
    } catch { setExerciseFormError(exerciseSetError, "We couldn't load this day's steps. Please try again."); }
}


async function saveExerciseGoal(exerciseName, targetReps, reset = false) {

    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");

    if (!sessionToken || !athleteId) {

        throw new Error("GymPact is locked.");

    }

    const supabase = GymPactSupabase.getClient();
    const { data, error } = await supabase.functions.invoke(
        "save-exercise-goal",
        { body: { sessionToken, userId: athleteId, exerciseName, targetReps, reset } }
    );

    if (error || !data?.tracker) {

        throw error || new Error("Exercise goal was unavailable.");

    }

    exerciseTrackers = sortExerciseTrackers([
        ...exerciseTrackers.filter(tracker => {

            return tracker.exerciseName !== data.tracker.exerciseName;

        }),
        data.tracker
    ]);
    exerciseTrackersLoaded = true;
    renderExerciseTrackers();

}


async function resetExerciseTracker(tracker) {

    try {

        await saveExerciseGoal(
            tracker.exerciseName,
            tracker.targetReps,
            true
        );

    } catch (error) {

        console.error("Unable to reset exercise tracker.", error);
        alert("We couldn't reset that goal. Please try again.");

    }

}


function autoFillTrackedWorkout(exerciseName) {

    const tracker = getExerciseTracker(exerciseName);

    if (!tracker || tracker.status !== "completed") {

        return;

    }

    measurementRows.innerHTML = "";
    addMeasurementRow({ amount: tracker.totalSets, unit: "sets" });
    addMeasurementRow({ amount: tracker.totalReps, unit: "reps" });

}


function openCompletedExerciseWorkout(exerciseName) {

    workoutModal.style.display = "flex";

    const chip = Array.from(muscleChips).find(item => {

        return item.dataset.muscle === exerciseName;

    });

    if (chip) {

        chip.classList.add("selected");

    }

    autoFillTrackedWorkout(exerciseName);

}


skipExerciseTrackingButton.addEventListener("click", () => {

    exerciseTrackingChoiceModal.style.display = "none";

});


keepExerciseTrackerButton.addEventListener("click", closeRemoveExerciseTrackerModal);


confirmRemoveExerciseTrackerButton.addEventListener("click", removeExerciseTracker);


startExerciseTrackingButton.addEventListener("click", () => {

    exerciseTrackingChoiceModal.style.display = "none";
    openExerciseTargetModal(pendingTrackedExercise, "", false, true);

});


cancelExerciseTargetButton.addEventListener("click", () => {

    exerciseTargetModal.style.display = "none";

});


saveExerciseTargetButton.addEventListener("click", async () => {

    const target = Number(exerciseTargetReps.value);

    if (!Number.isInteger(target) || target <= 0) {

        setExerciseFormError(exerciseTargetError, "Enter a whole-number target greater than zero.");

        return;

    }

    saveExerciseTargetButton.disabled = true;
    setExerciseFormError(exerciseTargetError);

    try {

        await saveExerciseGoal(
            pendingTrackedExercise,
            target,
            targetModalResetsProgress
        );
        exerciseTargetModal.style.display = "none";

        if (returnToDashboardAfterTarget) {

            workoutModal.style.display = "none";
            resetWorkoutForm();

        }

    } catch (error) {

        console.error("Unable to save exercise target.", error);
        setExerciseFormError(exerciseTargetError, "We couldn't save that target. Please try again.");

    } finally {

        saveExerciseTargetButton.disabled = false;

    }

});


cancelExerciseSetButton.addEventListener("click", () => {

    logExerciseSetModal.style.display = "none";

});


saveExerciseSetButton.addEventListener("click", async () => {

    const reps = Number(exerciseSetReps.value);
    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const athleteId = sessionStorage.getItem("gymPactSelectedAthleteId");

    if (!Number.isInteger(reps) || (pendingTrackedExercise === "Steps" ? reps < 0 : reps <= 0)) {

        setExerciseFormError(
            exerciseSetError,
            pendingTrackedExercise === "Steps"
                ? "Enter a whole-number daily total of zero or more."
                : "Enter a whole-number rep count greater than zero."
        );

        return;

    }

    if (!sessionToken || !athleteId) {

        setExerciseFormError(exerciseSetError, "Unlock GymPact and choose an athlete first.");

        return;

    }

    saveExerciseSetButton.disabled = true;
    setExerciseFormError(exerciseSetError);

    try {

        const supabase = GymPactSupabase.getClient();
        const isStepsTracker = pendingTrackedExercise === "Steps";
        const { data, error } = await supabase.functions.invoke(
            isStepsTracker ? "daily-steps" : "log-exercise-set",
            {
                body: isStepsTracker
                    ? { action: "save", sessionToken, userId: athleteId, localDate: document.getElementById("daily-step-date").value, steps: reps }
                    : { sessionToken, userId: athleteId, exerciseName: pendingTrackedExercise, reps }
            }
        );

        if (error || !data?.tracker) {
            throw error || new Error(data?.error || "Exercise set was unavailable.");

        }

        logExerciseSetModal.style.display = "none";
        await loadExerciseTrackers({ preserveOnError: true });
        await loadCurrentChallenge({ preserveOnError: true });
        if (isStepsTracker && currentChallenge?.id && activeDashboardTab === "progress" && progressSelectedRequirementType === "steps") {
            pactStepBreakdown = null;
            pactStepBreakdownPactId = null;
            pactStepBreakdownRequest = null;
            await loadPactStepBreakdown(currentChallenge);
        }

        if (data.pactParticipantComplete) {

            showPactCompletionCelebration(data.pactId, athleteId);

        } else if (data.justCompleted) {

            showPactCelebration(`🎉 ${pendingTrackedExercise} goal reached!`);

        }

    } catch (error) {

        console.error("Unable to log exercise set.", error);
        setExerciseFormError(exerciseSetError, error?.message || "We couldn't save those daily steps. Please try again.");

    } finally {

        saveExerciseSetButton.disabled = false;

    }

});


function prepareWorkoutPhoto(photo) {

    return new Promise((resolve, reject) => {

        const reader = new FileReader();


        reader.addEventListener("load", () => {

            const image = new Image();


            image.addEventListener("load", () => {

                const scale = Math.min(
                    1,
                    MAX_PHOTO_DIMENSION / Math.max(image.width, image.height)
                );

                let width = Math.round(image.width * scale);
                let height = Math.round(image.height * scale);
                let quality = 0.75;

                const canvas = document.createElement("canvas");
                const context = canvas.getContext("2d");


                while (true) {

                    canvas.width = width;
                    canvas.height = height;

                    context.drawImage(image, 0, 0, width, height);

                    const photoData = canvas.toDataURL("image/jpeg", quality);


                    if (
                        photoData.length <= MAX_PHOTO_DATA_LENGTH ||
                        Math.max(width, height) <= 320
                    ) {

                        resolve(photoData);

                        return;

                    }


                    if (quality > 0.45) {

                        quality -= 0.1;

                    } else {

                        width = Math.round(width * 0.75);
                        height = Math.round(height * 0.75);
                        quality = 0.75;

                    }

                }

            });


            image.addEventListener("error", reject);
            image.src = reader.result;

        });


        reader.addEventListener("error", reject);
        reader.readAsDataURL(photo);

    });

}


workoutPhotoInput.addEventListener("change", () => {

    const photo = workoutPhotoInput.files[0];

    selectedPhotoData = "";
    workoutPhotoPreview.hidden = true;
    workoutPhotoPreview.removeAttribute("src");

    if (!photo) {

        selectedPhotoDataReady = Promise.resolve("");

        return;

    }

    selectedPhotoDataReady = prepareWorkoutPhoto(photo)
        .then(photoData => {

            selectedPhotoData = photoData;
            workoutPhotoPreview.src = selectedPhotoData;
            workoutPhotoPreview.hidden = false;

            return selectedPhotoData;

        })
        .catch(() => {

            selectedPhotoData = "";

            return "";

        });

});


muscleChips.forEach(chip => {

    chip.addEventListener("click", async () => {

        chip.classList.toggle("selected");

        const exerciseName = chip.dataset.muscle;

        if (!chip.classList.contains("selected")) {

            return;

        }

        const isTrackedExercise = TRACKED_EXERCISES.includes(exerciseName);

        if (!isTrackedExercise) {

            return;

        }

        const tracker = getExerciseTracker(exerciseName);

        if (tracker) {

            autoFillTrackedWorkout(exerciseName);

            return;

        }

        // The decision must feel immediate. A background refresh may still be
        // in flight, but it must never make the Pushups/Pullups chip inert.
        openExerciseTrackingChoice(exerciseName);

        if (!exerciseTrackersLoaded) {

            loadExerciseTrackers()
                .then(() => {

                    const refreshedTracker = getExerciseTracker(exerciseName);

                    if (refreshedTracker) {

                        exerciseTrackingChoiceModal.style.display = "none";
                        autoFillTrackedWorkout(exerciseName);

                    }

                })
                .catch(error => {

                    console.error("Unable to check exercise tracking.", error);

                });

        }


    });

});


function addMeasurementRow(measurement = {}) {

    const row = document.createElement("div");
    const amount = document.createElement("input");
    const unit = document.createElement("select");
    const removeButton = document.createElement("button");

    row.classList.add("measurement-row");

    amount.classList.add("measurement-amount");
    amount.type = "number";
    amount.min = "0.01";
    amount.step = "any";
    amount.inputMode = "decimal";
    amount.placeholder = "Amount";
    amount.value = measurement.amount ?? "";
    amount.setAttribute("aria-label", "Measurement amount");

    unit.classList.add("measurement-unit");
    unit.setAttribute("aria-label", "Measurement unit");

    MEASUREMENT_UNITS.forEach(unitName => {

        const option = document.createElement("option");

        option.value = unitName;
        option.textContent = unitName;
        option.selected = (measurement.unit || "minutes") === unitName;
        unit.appendChild(option);

    });

    removeButton.classList.add("remove-measurement-button");
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", () => {

        row.remove();

    });

    row.append(amount, unit, removeButton);
    measurementRows.appendChild(row);

}


function getMeasurements() {

    const rows = measurementRows.querySelectorAll(".measurement-row");
    const measurements = [];

    if (rows.length === 0) {

        return { measurements, hasInvalidRows: false };

    }

    for (const row of rows) {

        const amountInput = row.querySelector(".measurement-amount");
        const unitSelect = row.querySelector(".measurement-unit");
        const amount = Number(amountInput.value);

        if (
            !amountInput.value.trim() ||
            !Number.isFinite(amount) ||
            amount <= 0 ||
            !MEASUREMENT_UNITS.includes(unitSelect.value)
        ) {

            return { measurements: [], hasInvalidRows: true };

        }

        measurements.push({ amount, unit: unitSelect.value });

    }

    return { measurements, hasInvalidRows: false };

}


function resetWorkoutForm() {

    measurementRows.innerHTML = "";
    addMeasurementRow();

    workoutPhotoInput.value = "";
    selectedPhotoData = "";
    selectedPhotoDataReady = Promise.resolve("");
    workoutPhotoPreview.hidden = true;
    workoutPhotoPreview.removeAttribute("src");
    document.getElementById("workout-notes").value = "";

    muscleChips.forEach(chip => {

        chip.classList.remove("selected");

    });

}


addMeasurementButton.addEventListener("click", () => {

    addMeasurementRow();

});

addMeasurementRow();

const saveWorkoutButton =
    document.getElementById("save-workout");


saveWorkoutButton.addEventListener("click", async () => {


    const selectedMuscles = [];


    muscleChips.forEach(chip => {

        if (chip.classList.contains("selected")) {

            selectedMuscles.push(chip.dataset.muscle);

        }

    });


    const activityName = selectedMuscles.join(" · ");

    const { measurements, hasInvalidRows } = getMeasurements();


    const photo =
        document.getElementById("workout-photo").files[0];


    const notes =
        document.getElementById("workout-notes").value;



    if (selectedMuscles.length === 0) {

        alert("Please select at least one muscle group.");

        return;

    }


    if (hasInvalidRows) {

        alert("Each measurement needs an amount greater than zero.");

        return;

    }


    if (measurements.length === 0) {

        alert("Please add at least one measurement.");

        return;

    }


    if (!photo) {

        alert("Please upload workout proof.");

        return;

    }


    const photoData = await selectedPhotoDataReady;


    if (!photoData) {

        alert("We couldn't read that photo. Please choose it again.");

        return;

    }



    const sessionToken = sessionStorage.getItem("gymPactSessionToken");
    const selectedAthleteId = sessionStorage.getItem(
        "gymPactSelectedAthleteId"
    );

    if (!sessionToken || !selectedAthleteId) {

        alert("Please unlock GymPact and choose your athlete first.");

        return;

    }

    saveWorkoutButton.disabled = true;

    try {

        const photoBlob = await fetch(photoData)
            .then(response => response.blob());
        const workoutForm = new FormData();

        workoutForm.append("sessionToken", sessionToken);
        workoutForm.append("userId", selectedAthleteId);
        workoutForm.append("muscles", JSON.stringify(selectedMuscles));
        workoutForm.append("activityName", activityName);
        workoutForm.append("measurements", JSON.stringify(measurements));
        workoutForm.append("notes", notes);
        workoutForm.append("photo", photoBlob, "workout-proof.jpg");

        const supabase = GymPactSupabase.getClient();
        const { data, error } = await supabase.functions.invoke(
            "create-workout",
            { body: workoutForm }
        );

        if (error) {
            throw error;
        }

        await Promise.all([
            loadDashboardMetrics(),
            loadCurrentChallenge()
        ]);

        if (data?.pactParticipantComplete) {

            showPactCompletionCelebration(data.pactId, selectedAthleteId);

        }

    } catch (error) {

        console.error("Unable to log workout.", error);
        alert("We couldn't save that workout. Please try again.");

        return;

    } finally {

        saveWorkoutButton.disabled = false;

    }

    // close modal

workoutModal.style.display = "none";


// reset form

resetWorkoutForm();


alert("Workout logged successfully 💪");


});

const requestedQuickAction = new URLSearchParams(window.location.search).get("quickAction");

if (["exercise", "tracker", "week-pact", "month-pact"].includes(requestedQuickAction)) {

    const requestedUrl = new URL(window.location.href);
    requestedUrl.searchParams.delete("quickAction");
    window.history.replaceState({}, "", `${requestedUrl.pathname}${requestedUrl.search}`);

    requestAnimationFrame(async () => {

        if (requestedQuickAction === "exercise") workoutModal.style.display = "flex";
        if (requestedQuickAction === "tracker") await openQuickExercise();
        if (requestedQuickAction === "week-pact") await startWeeklyPact();
        if (requestedQuickAction === "month-pact") await openQuickMonthlyPact();

    });

}
