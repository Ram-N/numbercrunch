import type { Difficulty } from './types'

/** [tiles in the pool, digits in the answer] */
export type Shape = readonly [pool: number, length: number]

export interface DifficultyRules {
  shapes: Shape[]
  /** Un-Factor: the tiles are the answer, so pool = length (3: it's PrimeLocation-only, and primes are 3-digit). */
  swapShapes: Shape[]
  /** Most valid answers allowed; null = no cap. Every puzzle needs ≥ 1, and never all arrangements. */
  cap: number | null
  /** Copies of one digit allowed in a pool. Hard needs repeats: see docs/01 §2. */
  maxRepeat: number
}

// PRD §3
export const RULES: Record<Difficulty, DifficultyRules> = {
  easy: {
    shapes: [
      [3, 3],
      [4, 3],
    ],
    swapShapes: [[3, 3]],
    cap: null,
    maxRepeat: 1,
  },
  medium: {
    shapes: [
      [4, 3],
      [4, 4],
    ],
    swapShapes: [[3, 3]],
    cap: 3,
    maxRepeat: 1,
  },
  hard: {
    shapes: [
      [4, 3],
      [4, 4],
      [5, 3],
      [5, 4],
      [5, 5],
    ],
    swapShapes: [[3, 3]],
    cap: 2,
    maxRepeat: 2,
  },
}
