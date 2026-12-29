export type CategoryId = 'prime' | 'multiple' | 'square'
export type Variant = 'standard' | 'unfactor' | 'remainder'
export type Difficulty = 'easy' | 'medium' | 'hard'

/** Category parameters. Prime and square take none; multiple takes a divisor and target remainder. */
export interface Params {
  divisor?: number
  remainder?: number
}

export interface Puzzle {
  /** Stable across days, for answer recording: category:variant:params:sortedPool:length[:start] */
  id: string
  category: CategoryId
  variant: Variant
  difficulty: Difficulty
  params: Params
  /** Tiles in display order. For Un-Factor, the starting arrangement in the slots. */
  tiles: number[]
  length: number
  /** Ascending (already limited to answers that keep the given digit in place). */
  validSolutions: number[]
  /** A tile placed for the player and locked: `tiles[tile]` sits in `slot`. */
  given?: { slot: number; tile: number }
}

/** What the player was told up front, for puzzle-specific rules and tips. */
export interface Given {
  firstDigit: number
  length: number
}

export function givenOf(p: Puzzle): Given | undefined {
  return p.given ? { firstDigit: p.tiles[p.given.tile]!, length: p.length } : undefined
}

export interface Explanation {
  reason: string
  smallestFactor?: number
  remainder?: number
  nearestSquare?: number
}

export interface ValidationResult extends Explanation {
  isValid: boolean
  submittedNumber: number
  tip: string
}

/** Why a submission is refused before scoring; refusals never use up the attempt. */
export type GuardError = 'incomplete' | 'leading-zero' | 'not-from-pool' | 'not-one-swap'

export const VARIANT_LABEL: Record<Variant, string | null> = {
  standard: null,
  unfactor: 'Un-Factor',
  remainder: 'Remainder Target',
}
