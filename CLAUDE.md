# CLAUDE.md — NumberCrunch

Daily math puzzle: 8 one-shot rounds of arranging digits into primes, multiples and perfect squares. Spec: `docs/00_PRD.md`.
How to run, test and reset it: `docs/02_Running_and_Testing.md`. Build plan and phase status: `docs/01_Implementation_Plan.md` (keep it updated when a phase finishes).

## Commands (Node 22: `source ~/.nvm/nvm.sh && nvm use` first; WSL's default is 20)
```bash
npm run dev            # → http://localhost:5180
npm run build          # type-check + build
npm run test:unit      # Vitest (watch); `npx vitest run` for one pass
npm run lint           # oxlint + eslint; keep it at zero
```

## Key rules
- **Math is never wrong.** Every puzzle's `validSolutions` must equal a brute-force search; tests prove it. Integer arithmetic only.
- **Engine stays pure:** `src/engine/` has zero Vue/Pinia imports.
- **Same date = same set:** the daily seed comes from the UTC date string only (`engine/rng.ts`); no other randomness in the daily path. A change that alters generated puzzles must update the date snapshot test deliberately.
- **One shot survives reload:** save a submitted answer before showing feedback; a submitted round never offers a new attempt.
- **Categories plug in** through the category registry; the game engine never names a category.
- **UI:** shadcn-vue (`npx shadcn-vue@latest add <component>`), themed via the CSS variables in `src/assets/main.css`; don't edit `src/components/ui/` beyond what the theme can't do. Dark theme (`class="dark"` on `<html>`).
- No backend. Optional sign-in and answer saving later go through games-api's shared `auth.js`, like DateGolf.
