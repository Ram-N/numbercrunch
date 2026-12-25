import type { CategoryId, Difficulty, Explanation, Params, Variant } from '../types'

/** One puzzle category. New categories plug in here; the generator and validator never name one. */
export interface Category {
  id: CategoryId
  /** CamelCase brand name shown in the UI (PrimeLocation, MultipleChoice, SquareDance). */
  name: string
  variants(difficulty: Difficulty): Variant[]
  /** Longest answer this category allows, whatever the difficulty's shapes say. */
  maxLength?: number
  /** Parameter choices for an answer length, grouped so each group is equally likely (one group per divisor). */
  paramGroups(difficulty: Difficulty, variant: Variant, length: number): Params[][]
  /** Short stable key for puzzle ids. */
  paramKey(params: Params): string
  test(n: number, params: Params): boolean
  /** Why n passes or fails, with the math shown. */
  explain(n: number, params: Params): Explanation
  /** Rule Card: the general rule for this puzzle, shown on request before submitting. */
  rule(params: Params, variant: Variant): string
  /** "Easy Spot" tip, chosen to fit n (the submitted number). */
  tip(n: number, params: Params): string
  /** The challenge line, e.g. "Make a 4-digit prime". */
  prompt(params: Params, variant: Variant, length: number): string
}
