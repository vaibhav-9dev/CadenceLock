
"use strict";

// ==========================================
// 1. DOM ELEMENTS
// ==========================================

const enrollInput = document.getElementById("enrollInput");
const verifyInput = document.getElementById("verifyInput");

const enrollBtn = document.getElementById("enrollBtn");
const verifyBtn = document.getElementById("verifyBtn");

const enrollStatus = document.getElementById("enrollStatus");
const verifyStatus = document.getElementById("verifyStatus");

const tolerance = document.getElementById("tolerance");
const toleranceValue = document.getElementById("toleranceValue");

const cadenceBars = document.getElementById("cadenceBars");
const historyElement = document.getElementById("history");


// ==========================================
// 2. APPLICATION STATE
// ==========================================

let enrollmentAttempts = [];

let profile = JSON.parse(
    localStorage.getItem("cadenceProfile") || "null"
);

let attemptHistory = [];

let enrollTimes = [];
let verifyTimes = [];


// ==========================================
// 3. KEYBOARD TIMING CAPTURE
// ==========================================

function setupKeyboardTracking(input, getTimes, setTimes) {

    input.addEventListener("keydown", function (event) {

        // Ignore held-down key repetitions
        if (event.repeat) {
            event.preventDefault();
            return;
        }

        let times = getTimes();

        const start = input.selectionStart;
        const end = input.selectionEnd;

        // Handle Backspace
        if (event.key === "Backspace") {

            event.preventDefault();

            if (start !== end) {
                input.value =
                    input.value.slice(0, start) +
                    input.value.slice(end);

                times.splice(start, end - start);

                input.setSelectionRange(start, start);

            } else if (start > 0) {

                input.value =
                    input.value.slice(0, start - 1) +
                    input.value.slice(end);

                times.splice(start - 1, 1);

                input.setSelectionRange(start - 1, start - 1);
            }

            setTimes(times);
            return;
        }

        // Handle Delete
        if (event.key === "Delete") {

            event.preventDefault();

            if (start !== end) {

                input.value =
                    input.value.slice(0, start) +
                    input.value.slice(end);

                times.splice(start, end - start);

            } else if (start < input.value.length) {

                input.value =
                    input.value.slice(0, start) +
                    input.value.slice(start + 1);

                times.splice(start, 1);
            }

            setTimes(times);
            input.setSelectionRange(start, start);
            return;
        }

        // Ignore non-character keys and shortcuts
        if (
            event.key.length !== 1 ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey
        ) {
            return;
        }

        // Record high-resolution timestamp
        const timestamp = performance.now();

        // Replace selected characters if necessary
        const inserted = event.key;

        input.value =
            input.value.slice(0, start) +
            inserted +
            input.value.slice(end);

        times.splice(start, end - start, timestamp);

        // Move cursor forward
        input.setSelectionRange(
            start + inserted.length,
            start + inserted.length
        );

        setTimes(times);

        event.preventDefault();
    });

    // Block clipboard paste
    input.addEventListener("paste", function (event) {
        event.preventDefault();
    });

    // Block drag-and-drop text insertion
    input.addEventListener("drop", function (event) {
        event.preventDefault();
    });

    // Prevent accidental text insertion through other input methods.
    // Keyboard input is managed by the keydown handler.
    input.addEventListener("beforeinput", function (event) {
        if (event.inputType === "insertFromPaste") {
            event.preventDefault();
        }
    });
}


// ==========================================
// 4. INITIALIZE KEYBOARD TRACKING
// ==========================================

setupKeyboardTracking(
    enrollInput,
    () => enrollTimes,
    value => enrollTimes = value
);

setupKeyboardTracking(
    verifyInput,
    () => verifyTimes,
    value => verifyTimes = value
);


// ==========================================
// 5. CALCULATE INTER-KEY INTERVALS
// ==========================================

function getIntervals(timestamps) {

    const deltas = [];

    for (let i = 1; i < timestamps.length; i++) {

        deltas.push(
            timestamps[i] - timestamps[i - 1]
        );
    }

    return deltas;
}


// ==========================================
// 6. ENROLLMENT SYSTEM
// ==========================================

enrollBtn.addEventListener("click", function () {

    const phrase = enrollInput.value;

    if (phrase.length < 2) {

        showMessage(
            enrollStatus,
            "Enter at least 2 characters.",
            false
        );

        return;
    }

    const intervals = getIntervals(enrollTimes);

    if (intervals.length !== phrase.length - 1) {

        showMessage(
            enrollStatus,
            "Invalid timing data. Try again.",
            false
        );

        return;
    }

    // Ensure all three attempts use the same phrase
    if (
        enrollmentAttempts.length > 0 &&
        enrollmentAttempts[0].phrase !== phrase
    ) {

        enrollmentAttempts = [];

        showMessage(
            enrollStatus,
            "Passphrase changed. Starting enrollment again.",
            false
        );

    }

    enrollmentAttempts.push({
        phrase: phrase,
        intervals: intervals
    });

    const completed = enrollmentAttempts.length;

    enrollInput.value = "";
    enrollTimes = [];

    if (completed < 3) {

        showMessage(
            enrollStatus,
            `Attempt ${completed}/3 completed. Type again.`,
            true
        );

        return;
    }

    // Calculate average interval at every position
    const averageIntervals = [];

    for (let i = 0; i < intervals.length; i++) {

        const average =
            enrollmentAttempts.reduce(
                (sum, attempt) =>
                    sum + attempt.intervals[i],
                0
            ) / 3;

        averageIntervals.push(average);
    }

    // Save enrollment profile
    profile = {
        phrase: enrollmentAttempts[0].phrase,
        intervals: averageIntervals
    };

    localStorage.setItem(
        "cadenceProfile",
        JSON.stringify(profile)
    );

    enrollmentAttempts = [];

    showMessage(
        enrollStatus,
        "Enrollment successful! Profile saved.",
        true
    );
});


// ==========================================
// 7. SIMILARITY SCORING
// ==========================================

function calculateSimilarity(expected, actual) {

    if (
        expected.length !== actual.length ||
        expected.length === 0
    ) {
        return 0;
    }

    let totalScore = 0;

    for (let i = 0; i < expected.length; i++) {

        const difference = Math.abs(
            expected[i] - actual[i]
        );

        // Relative timing error
        const error = difference / Math.max(expected[i], 1);

        // Score ranges from 0 to 100
        const score = Math.max(
            0,
            1 - error
        ) * 100;

        totalScore += score;
    }

    return totalScore / expected.length;
}


// ==========================================
// 8. VERIFICATION SYSTEM
// ==========================================

verifyBtn.addEventListener("click", function () {

    if (!profile) {

        showMessage(
            verifyStatus,
            "No enrolled profile found. Enroll first.",
            false
        );

        return;
    }

    const phrase = verifyInput.value;

    if (phrase.length < 2) {

        showMessage(
            verifyStatus,
            "Enter your passphrase.",
            false
        );

        return;
    }

    const actualIntervals = getIntervals(verifyTimes);

    // Check passphrase and interval count
    if (
        phrase !== profile.phrase ||
        actualIntervals.length !== profile.intervals.length
    ) {

        showMessage(
            verifyStatus,
            "ACCESS DENIED — Passphrase mismatch.",
            false
        );

        renderCadence(
            profile.intervals,
            actualIntervals
        );

        addHistory("DENIED", 0);

        resetVerification();
        return;
    }

    // Calculate rhythm similarity
    const similarity = calculateSimilarity(
        profile.intervals,
        actualIntervals
    );

    // Slider represents maximum allowed timing deviation
    const allowedDeviation = Number(tolerance.value);

    const minimumScore = 100 - allowedDeviation;

    const unlocked = similarity >= minimumScore;

    if (unlocked) {

        showMessage(
            verifyStatus,
            `ACCESS GRANTED — Match: ${similarity.toFixed(1)}%`,
            true
        );

    } else {

        showMessage(
            verifyStatus,
            `ACCESS DENIED — Match: ${similarity.toFixed(1)}%`,
            false
        );
    }

    renderCadence(
        profile.intervals,
        actualIntervals
    );

    addHistory(
        unlocked ? "UNLOCKED" : "DENIED",
        similarity
    );

    resetVerification();
});


// ==========================================
// 9. LIVE CADENCE VISUALIZATION
// ==========================================

function renderCadence(expected, actual) {

    cadenceBars.innerHTML = "";

    const maxValue = Math.max(
        ...expected,
        ...actual,
        1
    );

    for (let i = 0; i < expected.length; i++) {

        const expectedWidth =
            (expected[i] / maxValue) * 100;

        const actualWidth =
            actual[i] !== undefined
                ? (actual[i] / maxValue) * 100
                : 0;

        const row = document.createElement("div");

        row.className = "cadence-row";

        row.innerHTML = `
            <span>Gap ${i + 1}</span>

            <div>
                <div class="bar-track">
                    <div class="bar expected"
                         style="width:${expectedWidth}%">
                    </div>
                </div>

                <div class="bar-track">
                    <div class="bar actual"
                         style="width:${actualWidth}%">
                    </div>
                </div>
            </div>

            <span>${actual[i] !== undefined
                ? actual[i].toFixed(0) + "ms"
                : "--"}</span>
        `;

        cadenceBars.appendChild(row);
    }
}


// ==========================================
// 10. ATTEMPT HISTORY
// ==========================================

function addHistory(status, score) {

    attemptHistory.unshift({
        status: status,
        score: score.toFixed(1),
        time: new Date().toLocaleTimeString()
    });

    // Retain only the latest five attempts
    attemptHistory = attemptHistory.slice(0, 5);

    historyElement.innerHTML = "";

    attemptHistory.forEach(attempt => {

        const item = document.createElement("p");

        item.textContent =
            `${attempt.time} | ${attempt.status} | ${attempt.score}%`;

        historyElement.appendChild(item);
    });
}


// ==========================================
// 11. TOLERANCE SLIDER
// ==========================================

tolerance.addEventListener("input", function () {

    toleranceValue.textContent =
        `${tolerance.value}%`;
});


// ==========================================
// 12. HELPER FUNCTIONS
// ==========================================

function showMessage(element, message, success) {

    element.textContent = message;

    element.className = success
        ? "success"
        : "error";
}

function resetVerification() {

    verifyInput.value = "";
    verifyTimes = [];
}


// ==========================================
// 13. INITIALIZATION
// ==========================================

if (profile) {

    showMessage(
        enrollStatus,
        "Existing enrollment profile loaded.",
        true
    );

}

console.log("CadenceLock initialized successfully.");
