# PRD: NumberCrunch
**Tagline:** Five puzzles. One shot.
**Sub-games:** PrimeLocation, MultipleChoice, SquareDance
**Status:** Finalized MVP Specification
**Version:** 2.2

> **Revised 2026-12-25:** the Daily Puzzle and Practice sets are **5 puzzles**: 1 PrimeLocation, 2 MultipleChoice, 2 SquareDance, shuffled each day across the difficulty order Easy, Easy, Medium, Medium, Hard. **PrimeLocation answers are always 3 digits**, and **Un-Factor is Practice-only** (a 3-tile swap). Where this document says 8 rounds or a 3/3/2 mix, read 5 and 1 prime / 2 / 2. Other changes since 2.1 (divisors, Rule Card, free placement) are in `01_Implementation_Plan.md` §7–9.

---

## 1. Product Overview
**NumberCrunch** is a collection of crisp, one-shot number rearrangement puzzles. Players arrange a given pool of digits into slots to satisfy a specific mathematical property.

Every standard game consists of **8 puzzles** with a strict **single attempt per round**. You get it right (`+1`) or you do not (`0`). There are no multi-guess penalties or endless retries within a round.

### Core Loop
1. Display a pool of digits and a mathematical challenge.
2. Player selects and arranges digits using tap-to-place, tap-to-swap, drag-and-drop, or keyboard input.
3. Player submits their answer (one attempt only).
4. Validate mathematically and award **1 point** (correct) or **0 points** (incorrect).
5. Immediately reveal diagnostic math feedback, **all** valid solutions, and an "Easy Spot" learning tip with zero extra clicks required.

### Core Sub-games
| Sub-game | Objective |
| :--- | :--- |
| **PrimeLocation** | Rearrange digits to form a prime number. Includes *Un-Factor* two-tile swap variants. |
| **MultipleChoice** | Rearrange digits to form a number divisible by a target integer. Includes *Remainder Target* variants. |
| **SquareDance** | Rearrange digits to form a perfect square. |

**Branding Convention:** Use strict CamelCase across the UI, buttons, and share cards (`NumberCrunch`, `PrimeLocation`, `MultipleChoice`, `SquareDance`).

---

## 2. Game Modes
* **Daily Puzzle (Default Landing View):** One deterministic, date-seeded 8-puzzle set shared by all players each day.
  * Fixed category mix: **3 PrimeLocation, 3 MultipleChoice, 2 SquareDance**.
  * Strict difficulty ramp from Easy to Hard.
  * Untimed by default.
* **Practice Mode:** Unlimited on-demand play to build intuition without affecting daily streaks. Includes:
  * *Category Focus:* Drill strictly PrimeLocation, MultipleChoice, or SquareDance.
  * *Hard Mode:* Medium/Hard puzzles only, with tight solution ceilings (max 1 to 2 valid answers).
  * *Marathon Mode:* Continuous stream of puzzles until the player gets one wrong or quits.
  * *Timed Mode (Optional Toggle):* Adds a **20-second countdown** per puzzle. If time expires, the round locks, scores `0`, and reveals all solutions.

---

## 3. Set Structure & Difficulty Ramp
Every Daily Puzzle and standard Practice set contains exactly 8 rounds:

| Rounds | Difficulty | Available Digits | Required Length | Valid Solution Cap |
| :--- | :--- | :--- | :--- | :--- |
| **1–2** | Easy | 3–4 digits | 3 digits | Unrestricted (avoid trivial all-pass) |
| **3–5** | Medium | 4 digits | 3–4 digits | Max 3 valid answers |
| **6–8** | Hard | 4–5 digits | 3–5 digits | Max 2 valid answers |

### Available Digits vs. Required Length
The number of provided digits does not have to equal the required answer length (for example, 5 digits provided, 3-digit prime required).
* Always display the required answer length explicitly.
* Each digit tile can be used at most once.
* Unused digits remain clearly visible in the pool tray.
* **Leading zeros are prohibited.**

---

## 4. Input Guardrails & Interactions

### Pre-Submit Blocking (No Accidental Penalties)
Because every round is one-shot, the UI must block invalid inputs before scoring:
* If fewer digits than required are placed, block submission and show an inline nudge.
* If `0` is placed in the first slot, gently shake the tile, show *"Cannot start with 0"*, and **do not consume the attempt**.

### Input Hierarchy
1. **Primary (Mobile & Desktop):** Tap-to-place (moves a tile from the pool to the next empty slot) and tap-to-swap (swapping two placed tiles).
2. **Secondary:** Drag-and-drop tile reordering.
3. **Desktop Keyboard Support:** Number keys to place tiles, `Backspace` to remove the last placed tile, `Enter` to submit.

---

## 5. Sub-game Rules & Variants

### 5.1 PrimeLocation
* **Standard:** Form a prime number of the required length from the digit pool.
* **Variant (MVP): Un-Factor.** The answer slots start pre-filled with a **composite** number. The player must swap **exactly two tiles** to transform it into a prime number.
* **Validation:** Deterministic integer-based trial division up to $\sqrt{n}$.

### 5.2 MultipleChoice
* **Standard:** Form a number divisible by a target integer (e.g., 7, 11, 13, 14, 17, 19, 25).
* **Variant (MVP): Remainder Target.** Used on Medium/Hard rounds. The player must form a number leaving a specific non-zero remainder when divided by the target (for example, *"Remainder of 1 when divided by 7"*).
* **Validation:** `number % divisor === targetRemainder` (defaults to `0`).

### 5.3 SquareDance
* **Standard:** Form a perfect square of the required length (e.g., 144, 625, 1089, 9801).
* **Pool Balance:** Limited to 2 rounds per Daily Puzzle to prevent memorization and repetition, since 3- and 4-digit perfect squares are relatively scarce.
* **Validation:** Integer-safe square root check (`root = Math.round(Math.sqrt(n)); return root * root === n`).

### 5.4 Future Categories (Post-MVP)
* **Perfect Cubes** (125, 216, 512, 1728)
* **Triangular Numbers** (10, 15, 21, 28, 36, 45)
* **Multiple Conditions** (e.g., divisible by 3 and 5, or square divisible by 11)
* **Exactly Three Factors** (squares of primes: 4, 9, 25, 49)
* **Extremes** (largest or smallest valid prime/multiple/square)

---

## 6. Scoring & Post-Round Learning Feedback

### Binary Scoring
* Correct single attempt: **`+1`**
* Incorrect or Timed Out: **`0`**
* Maximum Daily score: **`8 / 8`**

### Immediate Post-Submit Feedback (Zero Extra Taps)
Upon submission, lock the round and immediately render:
1. **Diagnostic Math Explanation (for misses):** Never show a generic "Wrong" message. Dynamically explain why the submitted number failed:
   * *PrimeLocation:* `"147 is composite. Divisible by 3 (3 × 49 = 147)."` (Always show smallest prime factor.)
   * *MultipleChoice:* `"862 ÷ 17 leaves a remainder of 12 (needed 0)."`
   * *SquareDance:* `"624 is not a square. It is 1 away from 25² (625)."`
2. **Full Solution Reveal:** Display **all** valid solutions discovered by the generator (e.g., `"Valid answers: 137, 173, 317"`).
3. **"Easy Spot" Tip:** Highlight a quick shortcut or rule for next time:
   * *PrimeLocation:* `"Ending rule: Primes larger than 5 only end in 1, 3, 7, or 9."`
   * *MultipleChoice (11):* `"Divisibility rule: Alternating sum of digits equals 0 or a multiple of 11."`
   * *SquareDance:* `"Ending rule: Perfect squares never end in 2, 3, 7, or 8."`

### End-of-Set Summary
Display after Round 8:
* Final Score (`X / 8`)
* Category breakdown (PrimeLocation `X/3`, MultipleChoice `X/3`, SquareDance `X/2`)
* Total time elapsed (displayed as a soft stat even in untimed mode)
* Current Daily Streak
* Copyable share grid without spoiling digits (e.g., `NumberCrunch 2026-12-23 · 6/8 🟩🟩🟩🟥🟩🟩🟥🟩`)
* Action buttons: `Practice Mode` and `Daily Summary`

---

## 7. Puzzle Generation Engine
1. Select category, variant (`standard`, `unfactor`, `remainder`), available digit count, and required answer length.
2. Generate candidate digit pool (prefer unique digits unless specifically flagged).
3. Exhaustively enumerate all valid permutations of the required length, skipping leading zeros.
4. Validate every permutation and store the complete `validSolutions[]` array.
5. **Quality Gate:**
   * At least 1 valid solution must exist.
   * Medium rounds: reject if `validSolutions.length > 3`.
   * Hard rounds: reject if `validSolutions.length > 2`.
6. **Daily Seeding:** Seed the PRNG with the current date string (`YYYY-MM-DD`) so every player gets the identical Daily Puzzle set with zero backend required.
7. **Un-Factor Generation:** Select a valid prime answer, pick two positions whose swap produces a composite number, and render that composite number as the initial board state.

---

## 8. Technical Architecture

### Core Modules
* **`ChallengeGenerator`**: Date-seeded daily generator and random practice generator with solution-cap filtering.
* **`MathValidator`**: Pure, UI-independent integer validators returning structured feedback:
  ```typescript
  export interface ValidationResult {
    isValid: boolean;
    submittedNumber: number;
    reason?: string;
    smallestFactor?: number;
    remainder?: number;
    nearestSquare?: number;
  }
  ```
* **`ArrangementUI`**: Handles tap-to-place, tap-to-swap, drag-and-drop, keyboard controls, and pre-submit guardrails.
* **`GameEngine`**: Manages the 8-round state machine, strict single-attempt lock, optional 20-second timer, and end-of-set summary.
* **`StorageLayer`**: `localStorage` persistence for Daily completion status, streak counts, and Practice Mode stats.

### Engineering Constraints
* Use integer arithmetic everywhere. Avoid floating-point precision bugs.
* Keep validation and puzzle generation completely decoupled from UI rendering.
* Prevent duplicate submission events from double-scoring or skipping rounds.
* Design challenge configs cleanly so new mathematical categories can be plugged in without rewriting `GameEngine`.

---

## 9. UI Layout
* **Top Bar:** Mode indicator (`Daily` / `Practice`), Round (`3 / 8`), Score (`2 / 2`), and optional `20s` countdown ring (shown only in Timed Mode).
* **Challenge Card:** Sub-game badge, variant tag (if applicable), and required length (e.g., `PrimeLocation · Un-Factor · 4 digits`).
* **Answer Slots:** Large, crisp target boxes matching the required answer length.
* **Digit Pool Tray:** Large, touch-friendly tiles. Unused digits stay clearly visible.
* **Action Bar:** `Submit` and `Reset`.
* **Feedback Panel (Post-Submit):** Result badge, diagnostic explanation, full list of valid answers, "Easy Spot" learning tip, and `Next Puzzle` button.

---

## 10. MVP Acceptance Criteria
1. Opening the app loads directly into the **Daily Puzzle** (untimed, 8 rounds, fixed 3/3/2 mix).
2. Two players opening the Daily Puzzle on the same date receive the exact same 8 puzzles.
3. Submitting an incomplete number or a leading zero blocks submission without consuming the attempt.
4. Submitting a valid-length number immediately locks the round, awards `+1` or `0`, shows diagnostic math feedback, lists **all** valid answers, and displays an "Easy Spot" tip without requiring an extra click.
5. Players can switch to Practice Mode at any time for Category Focus, Hard Mode, Marathon Mode, or the optional 20-second Timed Mode.
6. Tap-to-place/swap works cleanly on mobile, and full keyboard controls work on desktop.
7. Medium rounds enforce `<= 3` valid solutions, and Hard rounds enforce `<= 2`.