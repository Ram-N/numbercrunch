# Running and testing NumberCrunch locally

## One-time setup

The project needs Node 22. WSL's default Node is 20, so switch first (the version is pinned in `.nvmrc`):

```bash
cd ~/projects/EduGames/NumberCrunch
source ~/.nvm/nvm.sh && nvm use
npm install
```

Run `nvm use` again in every new terminal before the commands below.

## Play it

```bash
npm run dev        # → http://localhost:5180
```

The page opens straight into today's Daily Puzzle; Practice Mode is at `/practice` (the tab in the top bar). Vite reloads the page when you save a file. The port is fixed (`strictPort`): if 5180 is busy, the server stops with an error instead of moving to another port; stop the other server first.

To check the production build:

```bash
npm run build      # type-check + build into dist/
npm run preview    # serves dist/ → http://localhost:4180
```

### A React page or 404s for `main.tsx`

If the console shows `main.tsx`, `@react-refresh`, `workbox` or `manifest.webmanifest` errors, that's another local app's service worker (a PWA such as OpenSpectrum or Reconnect) still controlling the port. NumberCrunch has no service worker. Fix: DevTools → Application → Service workers → **Unregister**, then Storage → **Clear site data**, and reload. NumberCrunch uses port 5180 so this shouldn't happen on its own address.

### Starting today's puzzle again

A played game is saved in the browser, so a reload never gives a second attempt. To start over, open DevTools → Application → Local Storage → `localhost:5180` and delete:

| Key | Holds |
|---|---|
| `numbercrunch_daily` | Today's 5 puzzles, your answers and the round you're on |
| `numbercrunch_stats` | Streak, games played, perfect games |
| `numbercrunch_practice_stats` | Practice rounds, accuracy, best marathon |
| `numbercrunch_practice_options` | The Practice options last chosen |

Or run `localStorage.clear()` in the DevTools console and reload.

### Which day you get

The puzzle set comes from today's **UTC** date. It changes at 00:00 UTC, which is 05:30 in India. In the evening in the US, you'll already get tomorrow's set. Everyone gets the same set on the same date.

## Tests

```bash
npx vitest run                    # all tests once (~2 s)
npm run test:unit                 # watch mode: re-runs on save
npx vitest run src/engine         # one folder
npx vitest run board              # files whose name matches "board"
```

What they cover:

| Area | Files | What they check |
|---|---|---|
| Math | `src/engine/__tests__/numberTheory.test.ts`, `categories.test.ts` | The prime check matches trial division for every number below 100,000; the explanations and tips are right |
| Puzzles | `generator.test.ts` | Every puzzle in 90 days of daily sets is checked against separate brute-force code (`bruteForce.ts`); the answer limits, the round mix (PrimeLocation last, always 3 digits) and the Easy → Hard order hold |
| Pinned dates | `__snapshots__/generator.test.ts.snap` | Three dates' puzzle sets are saved; any generator change that alters them fails |
| Answers | `validate.test.ts`, `board.test.ts` | Leading 0, incomplete answers, the Un-Factor one-swap rule, placing and swapping tiles |
| Game | `src/stores/__tests__/daily.test.ts`, `src/services/__tests__/persistence.test.ts` | Reload keeps a submitted round locked, a full 5-round game, streak counting |
| Practice | `src/engine/__tests__/practice.test.ts`, `src/stores/__tests__/practice.test.ts` | Focus and Hard Mode rules, Marathon ending at the first miss, the 20 s time-out (fake timers) |

### When the pinned-dates test fails

The test fails on purpose: changing the generator changes every player's puzzles for those dates, including today's for anyone halfway through it. If the change is intended, update the saved sets and commit the `.snap` file with the change:

```bash
npx vitest run -u
```

## Lint and type-check

```bash
npm run lint         # oxlint, then eslint (both with --fix); keep it at zero
npm run type-check   # vue-tsc only (npm run build also runs it)
```

Before committing, run all three: `npx vitest run`, `npm run lint` and `npm run build`.

## On a phone

Not set up yet; the game goes on Vercel at `numbercrunch.genwise.in` in phase 6. Until then, the browser's DevTools device mode (390 px wide) is what the layout was checked at. `npm run dev -- --host` serves on your network, but under WSL2 a phone usually can't reach it without Windows port forwarding (not tried for this repo).
