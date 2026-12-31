// Saves a finished Daily Puzzle to games-api (the shared GenWise backend) for signed-in players:
// streaks, the calendar, and every answer for item difficulty. games-api re-checks each answer.
// Sign-in and the save itself come from games-api's auth.js (window.genwiseAuth); guests send nothing.
import type { Puzzle } from '@/engine/types'
import type { RoundRecord } from './persistence'

export const GAME_ID = 'numbercrunch'

declare global {
  interface Window {
    genwiseAuth?: {
      recordAttempt(game: string, puzzleDate: string, answers: unknown[]): Promise<unknown>
      /** Newer auth.js only: the account's current streak, null when signed out */
      streak?(game: string): Promise<number | null>
      /** Resolves with the player (or null) once games-api has answered /me */
      ready?: Promise<{ id: string; name: string } | null>
    }
  }
}

/** One entry per round, in the shape games-api's numbercrunch parser expects. Empty unless every round is answered. */
export function numbercrunchAnswers(puzzles: Puzzle[], results: (RoundRecord | null)[]) {
  if (puzzles.length === 0 || results.some((r) => !r)) return []
  return puzzles.map((p, i) => {
    const r = results[i]!
    return {
      puzzle_id: p.id,
      category: p.category,
      variant: p.variant,
      ...(p.category === 'multiple'
        ? { divisor: p.params.divisor, remainder: p.params.remainder ?? 0 }
        : {}),
      tiles: p.tiles,
      length: p.length,
      digits: r.digits,
      rule_card: !!r.ruleCard,
      ms: Math.round(r.ms),
    }
  })
}

/**
 * Records a completed daily set. Safe to call again (games-api keeps the first), so it's also
 * called when a finished game is reloaded: that covers a failed save or a sign-in after playing.
 */
export async function saveAttempt(puzzleDate: string, answers: unknown[]) {
  if (answers.length === 0) return
  try {
    await window.genwiseAuth?.recordAttempt(GAME_ID, puzzleDate, answers)
  } catch {
    // Offline or games-api down: the next load of the finished game retries.
  }
}
