
# CadenceLock (Lite) — Keystroke Rhythm Authenticator

A biometric-style authentication application built using Vanilla HTML, CSS and JavaScript. It authenticates users based on their passphrase and unique typing rhythm.

# Live link:
https://cadencelock-beta.vercel.app/

## Features

- Three-attempt passphrase enrollment.
- High-resolution keystroke timing using `performance.now()`.
- Rhythm-based authentication.
- Average inter-key latency profile.
- Configurable tolerance slider.
- Similarity percentage calculation.
- Expected vs actual cadence visualization.
- Paste blocking.
- Backspace and Delete handling.
- Ignores repeated key events using `event.repeat`.
- Stores enrolled profiles in localStorage.
- Last five authentication attempts history.
- Responsive user interface.

## Technologies Used

- HTML5
- CSS3
- Vanilla JavaScript (ES6+)
- Performance API
- Browser localStorage

## Project Structure

```text
CadenceLock/
│
├── index.html
├── style.css
├── script.js
├── README.md
│
└── screenshots/
    ├── enrollment.png
    ├── authentication.png
    └── cadence.png
```

## How It Works
## Algorithm Documentation

### 1. Keystroke Timestamp Capture

CadenceLock captures the time at which each character is typed using the browser's High Resolution Time API:

```javascript
const timestamp = performance.now();
```

Unlike `Date.now()`, `performance.now()` provides high-resolution timestamps relative to the page's time origin.

Each valid character has a corresponding timestamp stored in an array.

For example:

```text
Input:       C    A    D    E
Timestamps:  100  250  430  600
```

### 2. Inter-Key Latency Calculation

The application calculates the time difference between consecutive keystrokes.

The formula is:

\[
\Delta t_i = t_{i+1} - t_i
\]

JavaScript implementation:

```javascript
function getIntervals(timestamps) {
    const deltas = [];

    for (let i = 1; i < timestamps.length; i++) {
        deltas.push(timestamps[i] - timestamps[i - 1]);
    }

    return deltas;
}
```

Example:

```text
Timestamps:       [100, 250, 430, 600]

Inter-key gaps:   [150, 180, 170] ms
```

These intervals represent the user's typing rhythm.

### 3. Enrollment and Profile Generation

The user enters the same passphrase three consecutive times.

For each attempt:

1. Capture keystroke timestamps.
2. Calculate inter-key intervals.
3. Store the interval sequence temporarily.
4. Verify that the passphrase matches previous enrollment attempts.

After three successful attempts, the application calculates the average interval at each position.

The formula is:

\[
E_i = \frac{T_{1i}+T_{2i}+T_{3i}}{3}
\]

Where:

- \(E_i\) = Average expected interval.
- \(T_{1i}\) = First attempt's interval.
- \(T_{2i}\) = Second attempt's interval.
- \(T_{3i}\) = Third attempt's interval.

Example:

| Attempt | Gap 1 | Gap 2 | Gap 3 |
|---|---:|---:|---:|
| 1 | 150 ms | 180 ms | 170 ms |
| 2 | 160 ms | 190 ms | 180 ms |
| 3 | 140 ms | 170 ms | 160 ms |
| **Average** | **150 ms** | **180 ms** | **170 ms** |

The resulting profile is:

```javascript
profile = {
    phrase: "CADE",
    intervals: [150, 180, 170]
};
```

The profile is saved in browser localStorage for future authentication attempts.

### 4. Input Validation and Timing Synchronization

The application maintains synchronization between the input characters and their timestamps.

- `event.repeat` ignores repeated keydown events.
- Backspace removes the corresponding character and timestamp.
- Delete removes the selected or next character and its timestamp.
- Shift and other non-character keys are ignored.
- Paste and drag-and-drop text insertion are blocked.

This ensures that the timing array represents the current input rather than previously deleted characters.

### 5. Similarity Score Calculation

During authentication, the newly captured intervals are compared against the enrolled profile.

For every interval, the application calculates the relative timing error.

The formula is:

\[
Error_i = \frac{|E_i-A_i|}{\max(E_i,1)}
\]

Where:

- \(E_i\) = Expected interval.
- \(A_i\) = Actual interval.

The individual similarity score is:

\[
S_i = \max(0,1-Error_i)\times100
\]

The final similarity percentage is the average of all individual scores:

\[
\boxed{S = \frac{1}{N}\sum_{i=1}^{N}S_i}
\]

Where \(N\) represents the number of inter-key intervals.

**Example calculation:**

Suppose:

- Expected interval = 200 ms.
- Actual interval = 300 ms.

\[
Error = \frac{|200-300|}{200}=0.5
\]

\[
Score = (1-0.5)\times100
\]

\[
\boxed{Score=50\%}
\]

Therefore, the similarity score for this interval is 50%.

JavaScript implementation:

```javascript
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

        const error = difference / Math.max(expected[i], 1);

        const score = Math.max(
            0,
            1 - error
        ) * 100;

        totalScore += score;
    }

    return totalScore / expected.length;
}
```

### 6. Tolerance-Based Authentication

The tolerance slider determines how much timing variation is permitted.

The minimum required similarity is:

\[
MinimumScore = 100 - Tolerance
\]

Authentication is granted when:

\[
Similarity \geq MinimumScore
\]

Example:

| Tolerance | Minimum Similarity |
|---|---:|
| 10% | 90% |
| 30% | 70% |
| 50% | 50% |
| 80% | 20% |

A higher tolerance makes authentication less strict, while a lower tolerance makes it stricter.

The application also checks whether the entered passphrase matches the enrolled passphrase and whether the interval counts are equal.

### 7. Authentication Decision

The final authentication process follows these steps:

1. Check whether an enrollment profile exists.
2. Verify the entered passphrase.
3. Calculate actual inter-key intervals.
4. Check whether the expected and actual interval counts match.
5. Calculate the similarity percentage.
6. Compare the similarity against the tolerance threshold.
7. Display ACCESS GRANTED or ACCESS DENIED.

### 8. Cadence Visualization

The application displays two horizontal bars for each inter-key interval:

- **Purple bar:** Expected interval from the enrolled profile.
- **Green bar:** Actual interval from the current attempt.

The bar widths are normalized against the largest interval in the comparison.

This provides a visual representation of differences between the enrolled and actual typing rhythms.

### 9. Attempt History

After each authentication attempt, the application records:

- Attempt time.
- Authentication status.
- Similarity percentage.

Only the latest five attempts are retained in the displayed history.

### Algorithm Summary

```text
USER INPUT
    |
    v
Capture Keystroke Timestamps
    |
    v
Calculate Inter-Key Intervals
    |
    v
Three Enrollment Attempts
    |
    v
Calculate Average Rhythm Profile
    |
    v
Save Profile in localStorage
    |
    v
New Authentication Attempt
    |
    v
Compare Expected and Actual Intervals
    |
    v
Calculate Similarity Percentage
    |
    v
Apply Tolerance Threshold
    |
    v
ACCESS GRANTED / ACCESS DENIED
```

**Note:** CadenceLock is an educational keystroke-dynamics demonstration. It uses a simple positional timing comparison algorithm rather than a production-grade biometric authentication model.


### 1. Enrollment Mode

The user enters a custom passphrase three consecutive times.

The application captures the timestamp of each keystroke using:

```javascript
performance.now();
```

Inter-key intervals are calculated by subtracting consecutive timestamps.

The average interval at each position is calculated across the three attempts and saved in localStorage.

### 2. Authentication Mode

During verification, the application captures a new sequence of keystroke timestamps.

It calculates the actual inter-key intervals and compares them with the stored enrollment profile.

If the passphrase matches and the similarity score satisfies the configured tolerance, access is granted.

### 3. Similarity Scoring Algorithm

The similarity score is calculated using:

```javascript
const difference = Math.abs(
    expected[i] - actual[i]
);

const error = difference / Math.max(expected[i], 1);

const score = Math.max(
    0,
    1 - error
) * 100;
```

The final similarity is the average of all individual interval scores.

```javascript
return totalScore / expected.length;
```

Authentication decision:

```javascript
const minimumScore = 100 - allowedDeviation;

const unlocked = similarity >= minimumScore;
```

## Technical Questions and Answers

### Question 01

**If I type 5 letters, hit Backspace twice, and then hold Shift for a capital letter, how does your keydown handler keep the timestamps synced with the actual text? Show me where you handle that in your code.**

**Answer:**

The `setupKeyboardTracking()` function maintains synchronization between the input characters and their timestamps.

1. Every valid character is recorded with `performance.now()`.
2. When Backspace is pressed, `event.preventDefault()` prevents the browser's default deletion.
3. The corresponding character and timestamp are removed using `splice()`.
4. When Shift is pressed, it is ignored because `event.key.length !== 1`.
5. The subsequent capital letter is recorded as a normal character with its own timestamp.
6. The `event.repeat` condition ignores repeated keydown events caused by holding a key.

Relevant Backspace code:

```javascript
if (event.key === "Backspace") {

    event.preventDefault();

    if (start > 0) {

        input.value =
            input.value.slice(0, start - 1) +
            input.value.slice(end);

        times.splice(start - 1, 1);

        input.setSelectionRange(
            start - 1,
            start - 1
        );
    }

    setTimes(times);
    return;
}
```

Character timestamp capture:

```javascript
const timestamp = performance.now();

times.splice(start, end - start, timestamp);

setTimes(times);
```

Therefore, when a character is deleted, its corresponding timestamp is also deleted, keeping the text and timestamp arrays synchronized.

### Question 02

**Open your scoring function. If the saved gap between two keys is 200ms and I type it in 300ms, what exact score does your code give me, and what changes when I drag the tolerance slider?**

**Answer:**

The `calculateSimilarity()` function calculates the similarity percentage using:

\[
Score = \max\left(0,1-\frac{|Expected-Actual|}{Expected}\right)\times100
\]

Given:

- Expected interval = 200 ms
- Actual interval = 300 ms

Calculation:

\[
Difference = |200-300|=100
\]

\[
Score = (1-\frac{100}{200})\times100
\]

\[
\boxed{Score=50\%}
\]

The tolerance slider changes the minimum similarity required for authentication.

The relevant code is:

```javascript
const allowedDeviation = Number(tolerance.value);

const minimumScore = 100 - allowedDeviation;

const unlocked = similarity >= minimumScore;
```

| Tolerance | Minimum Score | Result |
|---|---:|---|
| 10% | 90% | Denied |
| 30% | 70% | Denied |
| 50% | 50% | Granted |
| 80% | 20% | Granted |

Increasing tolerance makes authentication less strict, while decreasing tolerance makes it stricter.

## Screenshots

Add screenshots of your actual application in the `screenshots` folder.

### Enrollment

![Enrollment Screenshot](screenshots/enrollment.png)

### Authentication

![Authentication Screenshot](screenshots/authentication.png)

### Cadence Comparison

![Cadence Comparison Screenshot](screenshots/cadence.png)

## Installation and Execution

1. Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/CadenceLock.git
```

2. Open the project in VS Code.

3. Install the Live Server extension.

4. Right-click `index.html`.

5. Select **Open with Live Server**.

6. Enroll your passphrase three times.

7. Test authentication with different typing rhythms.

## Limitations

- This project is an educational demonstration, not production-grade biometric security.
- Browser timing may vary between devices.
- The enrolled profile is stored in browser localStorage.
- The current algorithm compares intervals position by position.
- The current implementation does not provide secure biometric template protection.

## Author

Vaibhav K

## License

This project is developed for educational purposes.
