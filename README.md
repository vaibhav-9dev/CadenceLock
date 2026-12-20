
# CadenceLock (Lite) — Keystroke Rhythm Authenticator

A biometric-style authentication application built using Vanilla HTML, CSS and JavaScript. It authenticates users based on their passphrase and unique typing rhythm.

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
