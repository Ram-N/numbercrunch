# NumberCrunch: Implementation Plan

Companion to `00_PRD.md`. Status: approved 2026-12-23. Phases 0–5 done (0–2 on 2026-12-23, 3–5 on 2026-12-24; phase 5's games-api change deployed 2026-12-25).

## 1. Shape: follow DateGolf

DateGolf is the closest sibling (daily, seeded, pure engine, games-api sign-in), so copy its structure:

| Concern | DateGolf | NumberCrunch |
|---|---|---|
| Stack | Vue 3 + Pinia + TS, Vite, Tailwind 4, Vitest, oxlint + eslint | Same. New UI, so shadcn-vue components (Button, Dialog, Toggle) + vue-sonner per the workspace default |
| Engine | `src/engine/` pure TS, zero Vue/Pinia | Same rule; it's the bulk of the work here |
| Daily seed | mulberry32 over the `YYYY-MM-DD` UTC string | Same function (copy, don't import across repos) |
| Data | SQLite → JSON export | **None.** Puzzles are computed, not authored. No data pipeline, no review dashboard |
| Persistence | `services/persistence.ts` (localStorage) | Same pattern |
| Sign-in / answers | `<genwise-auth>` + `genwiseAuth.recordAttempt()` | Same; game key `numbercrunch` |
| Hosting | Vercel, `dategolf.genwise.in`, SPA rewrite | Vercel, `numbercrunch.genwise.in` |

The big difference from History/Geography: there is no content to curate. Correctness is provable, so tests replace the content review step: every puzzle's `validSolutions` is checked by brute force in Vitest.

## 2. PRD issues found (feasibility check, 2026-12-23)

Every digit pool for the PRD's configs, enumerated (numbers are pools that give 1 or 2 solutions out of all pools).

| Config | Distinct digits only | Digits may repeat (max 2 of each) |
|---|---|---|
| Prime, pool 5, length 5 | **0 / 252** | 110 / 1452 |
| Prime, pool 5, length 4 | 3 / 252 | 194 / 1452 |
| ÷7, pool 5, length 4 | **0 / 252** | **0 / 1452** |
| ÷7 rem 3, pool 5, length 5 | 0 / 252 | 45 / 1452 |
| Square, pool 5, length 4 | 120 / 252 | 447 / 1452 |

Consequences:

1. **Hard rounds need repeated digits.** With 5 distinct digits, a 5-digit prime pool almost always has either 0 primes (digit sum divisible by 3) or many. PRD §7.2 says "prefer unique digits unless flagged"; Hard rounds will be flagged most of the time.
2. **Not every divisor fits every config** (÷7 with a 5-pool → 4 digits never has ≤2 answers: 120 arrangements, ~17 multiples). The generator picks the divisor from those that have puzzles for that config, not the other way round.
3. **Random pool + rejection is the wrong generator.** The whole space is tiny (≤1452 pools per config), so enumerate it once, keep the pools that pass the quality gate, and let the seed pick from that list. Benefits: it can never fail or loop, it's fast (well under 100 ms in the browser), and a test can report how many puzzles each config has, so an empty config is caught at build time, not on someone's daily.
4. **Un-Factor needs its own rules** the PRD leaves open:
   - Pool = the slots (no spare tiles); the start is composite with no leading zero.
   - `validSolutions` = primes reachable by **one** swap from the start. The caps apply to that list.
   - UI: after one swap, Submit is enabled and further swaps are allowed only as "undo" (back to start), so "exactly two tiles" is enforced by construction.
5. **Easy Spot tip should fit the miss**, not be fixed per category: digit sum divisible by 3 → digit-sum rule; ends in 0/2/4/5/6/8 → ending rule; square ending in 2/3/7/8 → ending rule; digital root not 1/4/7/9 → square digital-root rule. Fall back to the generic tip.
6. **Divisors without a classroom rule** (7, 13, 17, 19) give weak tips. Proposal: Easy/Medium draw from 3, 4, 6, 8, 9, 11, 12, 25 (all have rules students learn); Hard adds 7, 13, 17, 19 with "subtract the nearest multiple" style tips. The PRD's list (7, 11, 13, 14, 17, 19, 25) would make most tips "just divide".
7. **One-shot must survive reload.** Save the submitted answer to localStorage *before* showing feedback; on reload, a submitted round shows its result, never a fresh attempt. (Same idea as DateGolf's used-event rule.)
8. **Daily date = UTC** (DateGolf convention; rolls over at 05:30 IST, which suits GenWise students). Changing the generator changes past and today's puzzles, so a snapshot test pins the puzzles for a fixed set of dates; a deliberate change updates the snapshot from a future date only.

## 3. Engine design (`src/engine/`)

```
types.ts            Category, Variant, Difficulty, Puzzle, ValidationResult (PRD §8 + `tip`)
rng.ts              mulberry32, dateToSeed, pick/shuffle helpers
categories/         one file per category, all implementing one interface:
  index.ts          registry: { prime, multiple, square } (post-MVP: cube, triangular, …)
  prime.ts          test(n), explain(n) → smallest factor, tips(n, pool)
  multiple.ts       parameterised by divisor + remainder
  square.ts         nearest squares below/above, digital root
arrange.ts          distinct k-arrangements of a multiset, no leading zero (dedupe by value)
difficulty.ts       shapes (pool, length), caps and repeats per difficulty
numberTheory.ts     sieve-backed isPrime/smallestFactor, isqrt, digit helpers
catalogue.ts        enumerate pools per config → puzzles that pass the quality gate (memoised)
unfactor.ts         one-swap neighbourhood, start-state selection
generator.ts        daily(date) and practice(options, seed) → Puzzle[]
validate.ts         validate(puzzle, digits) → ValidationResult (+ guardrail errors for incomplete / leading 0)
share.ts            "NumberCrunch 2026-12-23 · 6/8 🟩🟩🟩🟥🟩🟩🟥🟩"
```

Category interface (so new categories plug in without touching the game engine, PRD §8):

```ts
interface Category<P = void> {
  id: 'prime' | 'multiple' | 'square'
  params(rand, difficulty): P[]          // e.g. divisors/remainders allowed at this difficulty
  test(n: number, p: P): boolean
  explain(n: number, p: P): ValidationResult  // diagnostic for a miss
  tip(n: number, pool: number[], p: P): string
}
```

As built, `explain`/`tip` take only `(n, params)`, and `paramGroups` replaces `params` so each divisor is equally likely however many remainders it has.

**Performance (measured 2026-12-23):** a cold `dailySet` takes 4–220 ms on a desktop (the 5-digit Un-Factor catalogue is the slow part), so maybe ~1 s on a phone. Phase 2 caches the day's set with the saved game, so it's paid once per day; if first load still feels slow, generate after first paint or make the catalogue lazy per pool.

Numbers stay ≤ 99,999, so plain `number` is integer-safe; `Math.isqrt` doesn't exist, so square check is `r = Math.round(Math.sqrt(n)); r*r === n` as the PRD says.

**Daily set:** rounds 1–8 get difficulty E E M M M H H H; the 3/3/2 category mix is shuffled over the rounds by the seed, with one constraint: at most one SquareDance in rounds 1–2 (Easy squares are scarce). Puzzle id for answer recording: `category:variant:param:sortedPool:length`, e.g. `multiple:remainder:7r3:13579:4` (stable, so the same puzzle recurring on another day counts as the same item).

## 4. App (`src/`)

- `stores/game.ts` (Pinia): mode, rounds, per-round state (placed tiles, submitted, result), timer, marathon streak. Guards against double submit (a `submitting` flag plus "already submitted" check).
- `views/DailyView.vue` (`/`), `views/PracticeView.vue` (`/practice`), summary as a phase of the daily view (DateGolf's landing / playing / revealing / complete).
- Components: `TopBar`, `ChallengeCard`, `AnswerSlots`, `DigitTray`, `ActionBar`, `FeedbackPanel`, `SummaryCard`, `TimerRing`.
- Input: tap-to-place / tap-to-swap first (one pointer handler); keyboard (digits, Backspace, Enter) via a composable. Drag-and-drop last, with pointer events (no library), since tap covers mobile.
- Guardrails (PRD §4): leading 0 is refused at placement time (shake + "Cannot start with 0"), so it can never reach Submit.
- As built (phase 2): arranging is a pure module, `engine/board.ts` (place, tap-to-select then swap/move, tap again to take back, Backspace, typed digits). The store is `stores/daily.ts`; the saved game (`services/persistence.ts`) holds the day's puzzles, so they are generated once a day. Un-Factor allows any swaps while arranging, and Submit refuses anything but exactly one swap from the start. Time is the sum of time on each round (a reload restarts the current round's clock). Theme: amber `--primary`, `--correct`/`--wrong` tokens in `main.css`.

## 5. Phases

| Phase | Work | Done when |
|---|---|---|
| 0 ✅ | Scaffold like DateGolf (create-vue, Tailwind 4, shadcn-vue, Vitest, lint), `CLAUDE.md`, `git init`, SPA `vercel.json` | `npm run build`, `test:unit`, `lint` clean |
| 1 ✅ | Engine (§3) with tests: validators vs brute force, catalogue counts per config, cap enforcement, Un-Factor one-swap rule, date determinism snapshot | Every config has puzzles; same date → same 8 puzzles |
| 2 ✅ | Daily UI: tap + keyboard, guardrails, feedback panel (diagnostic, all answers, tip), summary + share, localStorage resume/lock, streak | PRD §10 criteria 1–4, 6 (tap/keyboard), checked on phone width in Playwright |
| 3 ✅ | Practice: Category Focus, Hard, Marathon, Timed (20 s) | PRD §10 criteria 5, 7 |
| 4 ✅ | Drag-and-drop (done early, 2026-12-24, §8) | Works on touch and mouse |
| 5 ✅ | games-api: `numbercrunch` validator in `src/answers.ts` + route, `<genwise-auth>` with streak chip, `saveAttempt` on finish (answers: puzzle id, submitted number, correct, ms) | Signed-in play saves; guests send nothing |
| 6 ✅ | Deploy: Vercel project, `numbercrunch.genwise.in` (needs a TXT + CNAME from GenWise), link from games.genwise.in hub | Ram's call; outward-facing |
| Later | PRD §5.4 categories; "Math" as a third Elo subject in the item-difficulty plan | |


## 6. Decisions (Ram, 2026-12-23)

1. **Digits may repeat** (at most 2 of each), so the Hard configs exist (§2.1).
2. **Divisors:** 3, 4, 6, 8, 9, 11, 12, 25 for Easy/Medium; Hard adds 7, 13, 17, 19 (§2.6). *Revised 2026-12-24, below.*
3. **Repo:** own public repo `Ram-N/numbercrunch`.

## 7. Changes after first play (Ram, 2026-12-24)

Ram found Hard rounds too hard (a 5-digit multiple of 19 in particular). Changes:

1. **Divisors with a digit rule** (sums, last digits): 3, 4, 6, 8, 9, 11, 12, 15, 18, 25, 36, for every difficulty and length.
2. **Last-digit-trick divisors** 7, 13, 17, 19, 23: Hard only, and only for 3–4 digit answers. Each has a trick (n = 10a + b is a multiple of d exactly when a + m·b is: m = −2, 4, −5, 2, 7). A unit test proves each one for every n < 100,000. The Easy Spot tip works the trick on the submitted number (`77311 → 7731 + 2 = 7733 → … → 95 = 19 × 5`). Tricks keep divisibility, not remainders, so Remainder Target rounds still use peel-off.
3. **Rule Card:** a collapsible card before submitting with the general rule for the puzzle (every category). It doesn't change the score; `RoundRecord.ruleCard` records that it was opened, for the answer data in phase 5.
4. **Answer count** on the challenge card ("2 valid answers").

The pinned-dates snapshot was updated for this. Saved games keep their puzzles, so a game in progress didn't change.

## 8. Free placement and drag (Ram, 2026-12-24)

Filling slots left to right was too restrictive. Now (Un-Factor keeps tap-tap or drag to swap):

- **Tap a tile, then any slot:** the tile goes there; a tile already in that slot goes back to the tray. Tap a filled slot with nothing picked to send its tile back (undo). Tap the picked tile again to drop the pick.
- **Drag** (mouse and touch, pointer events in `composables/useTileDrag.ts`; HTML5 drag-and-drop doesn't fire on phones): tray tile → slot, slot → slot (move, or swap with a filled one), slot → tray (send back). Drop targets are `data-drop="slot:N"` / `data-drop="tray"`; a press becomes a drag after 6 px, and the click that follows a drag is ignored.
- **Keyboard** still fills the first empty slot. A 0 in the first slot is refused however it gets there.
- Logic is pure in `engine/board.ts` (`selectTile`, `tapSlot`, `dropTile`, `moveSlot`, `clearSlot`, `placeDigit`).
- Checked in Playwright with mouse drags and real touch events (CDP `Input.dispatchTouchEvent`) on a phone-sized touch context: the page doesn't scroll during a drag. Chrome drops a tap that lands within ~80 ms of a touch drag ending (no `click` fires; 400 ms is fine): browser behaviour, not a game bug, and faster than a person can tap.

## 9. Practice Mode as built (phase 3, 2026-12-24)

- `/practice`, reached from the Daily/Practice tabs in the top bar (any time) or the daily summary. Leaving the page abandons the run; the Daily game is untouched.
- Options (remembered in localStorage): Category Focus (All or one), Set of 8 or Marathon, Hard Mode, Timed. They combine freely, e.g. a Hard Timed SquareDance marathon.
- Difficulty by round: the daily ramp E E M M M H H H (Marathon stays Hard after round 6); Hard Mode is M M M then Hard, with a cap of 2 answers. No focus = the daily 3/3/2 mix (Set) or that mix's odds per round (Marathon). A run avoids repeating a puzzle.
- Timed: 20 s a round, ring next to Quit; at 0 the round locks as a miss ("Time's up", all answers, the Rule Card text as the tip). Answering stops the clock.
- Stats (localStorage, separate from the daily streak): rounds, accuracy, best marathon (normal and Hard kept apart). The summary compares with the best from before the run, so a tie isn't a "new best".
- Shared code: `stores/round.ts` (`createRound`: arranging, guards, submit, expire) and `components/RoundPlay.vue` (the play screen, drag, keyboard) serve both modes. Engine: `practicePuzzle` / `practiceSet` / `practiceDifficulty` in `generator.ts`; practice is random (`Math.random` seed), the daily stays date-seeded.
- Checked in Playwright at 390 and 360 px: a focused set, a Hard Timed marathon with a real 20 s time-out, switching back to an in-progress daily. The top bar stacks the tabs under the title so stats fit at 360 px.

## 10. games-api as built (phase 5, 2026-12-24)

- **games-api** (`Ram-N/games-api`, commit "feat: record NumberCrunch answers"): `src/numbercrunch.ts` parses each round and works out correctness itself (digits from the tiles, no leading 0, Un-Factor one swap, then prime / remainder / square). Registered on the shared answers router as `/numbercrunch/{attempts,stats,history}`; rows go to `game_attempts` (score/8) and `game_answers` (`item_id` = puzzle id, `score` 1/0, `detail` = category, variant, divisor, remainder, tiles, length, submitted, rule_card, ms). No migration needed.
- **NumberCrunch:** `auth.js` in `index.html`; `<genwise-auth game="NumberCrunch" stats="numbercrunch" welcome>` in the top bar (name hidden below 400 px). `services/gamesApi.ts` builds the answers; the daily store saves on the last round and re-sends when a finished game is reloaded (games-api keeps the first). Guests and Practice send nothing.
- **Tested** end to end against a local Worker (`wrangler dev`) with a throwaway user and session (recipe in notes-dev `item-difficulty.md`): the save, the 🔥 chip going 0 → 1, the re-send answered `already_recorded`, the progress calendar's gold ring. Test user deleted afterwards.
- **games-api deployed 2026-12-25.** Saving works once the game is served from a `*.genwise.in` address (phase 6); until then the game shows Sign in, and saving quietly does nothing.

## 11. Deployment (phase 6, started 2026-12-25)

- Vercel project `numbercrunch` (team ram-ns-projects), connected to `Ram-N/numbercrunch`: every push to `main` deploys. Live at https://numbercrunch-coral.vercel.app (sign-in doesn't work there: it needs a `*.genwise.in` address).
- Domain `numbercrunch.genwise.in` added to the project (Vercel API, since genwise.in isn't in Ram's account); waiting for GenWise to add, in genwise.in's Cloudflare DNS:
  - TXT `_vercel.genwise.in` = `vc-domain-verify=numbercrunch.genwise.in,5d00820cb0d9065e8ce3` (one more value beside the nine existing ones)
  - CNAME `numbercrunch` → `61ff9e019626a50c.vercel-dns-017.com`, DNS only (grey cloud)
- GenWise added both records 2026-12-25; the domain verified through the Vercel API (`POST /v9/projects/numbercrunch/domains/numbercrunch.genwise.in/verify`), the Let's Encrypt certificate followed within seconds. **Live at https://numbercrunch.genwise.in** (http redirects to https); `auth.js` and `/me` answer from this origin.
- Then: a card in a new Math Bar on games.genwise.in (GenWise adds it once the site loads; blurb sent).

## 12. Six puzzles a day (Ram, 2026-12-25)

Eight felt like too much. The daily and Practice sets are now 6: 2 of each category, Easy, Easy, Medium, Medium, Hard, Hard (`DAILY_DIFFICULTIES` / `DAILY_MIX` in `generator.ts`; Practice takes its size and ramp from them). Hard Mode stays M M M then Hard. A set also never repeats an answer across rounds (two squares both answering 361 wasted a round); `freshPuzzle` redraws up to 5 times, and a test checks 90 days. games-api needed no change: `max_score` is the number of answers sent. Pinned-dates snapshot updated; saved games in progress keep their 8.

## 13. Five puzzles, 3-digit primes (Ram, 2026-12-25)

4-digit primes are too hard to check by hand (testing needs primes up to 97; for 3 digits, up to 31). Now:
- **PrimeLocation answers are 3 digits everywhere** (`maxLength: 3` on the category; the generator drops longer shapes). Hard prime rounds draw 3 digits from 4–5 tiles with at most 2 answers.
- **Daily = 5 rounds:** 2 MultipleChoice + 2 SquareDance shuffled into rounds 1–4 (E E M M), then a Hard PrimeLocation. *Superseded 2026-12-28 (§15): all five are shuffled.* Practice sets follow the same order (or 5 of the focused category); Marathon picks any category evenly.
- **Un-Factor is Practice-only**, as a 3-tile swap (only 3 swaps, so the daily leaves it out: `exclude: ['unfactor']`).
- games-api unchanged (the parser already accepts 3-tile Un-Factor). Pinned-dates snapshot updated; games in progress keep their puzzles.

## 14. Divisors: no 25, tricks from Medium (Ram, 2026-12-27)

25 ("ends in 00, 25, 50 or 75") was too easy to be worth a round: dropped everywhere. The 5-round daily has no Hard multiples, so 7, 13, 17, 19, 23 never appeared; they're now allowed from Medium up (still 3–4 digit answers, each with its last-digit trick). Over 90 days, about 40% of Medium multiple rounds use one of them. Easy keeps the digit-rule divisors. Later the same day 3 and 4 went too (one-step checks), leaving 6, 8, 9, 11, 12, 15, 18, 36 everywhere, plus 7, 13, 17, 19, 23 from Medium. Over 90 days, about half of Medium multiple rounds use a trick divisor.

## 15. Prime round anywhere (Ram, 2026-12-28)

The 5 rounds stay Easy, Easy, Medium, Medium, Hard, but the categories (1 PrimeLocation, 2 MultipleChoice, 2 SquareDance) are shuffled across them each day, so the prime round can be Easy, Medium or Hard (`DAILY_MIX` in `generator.ts`). Still at most one SquareDance in the two Easy rounds. Over 90 days the prime sat in rounds 1–5 on 24/22/17/16/11 days: about chance by slot count. Practice sets shuffle the same way.

## 16. Squares: first digit given (Ram, 2026-12-28)

Ram brute-forced a 4-digit square: not fun. SquareDance answers of 4+ digits now come with the first digit placed and locked (`givesFirstDigitFrom: 4` on the category; `Puzzle.given`; id ends `:g<digit>`). The generator picks a pool and the first digit of one of its answers, keeps only answers with that digit, and requires a choice to remain. The prompt says "starting with 7"; the Rule Card teaches the root range (starts with 7, 4 digits → roots 84 to 89, so square those and match the tiles), and the tip works it on the answer. The given tile can't be moved, replaced or removed (`isLocked` in `board.ts`); `checkSubmission` refuses an answer without it. Tests: brute force with the lock, root ranges for every first digit and length 4–5, board behaviour.
