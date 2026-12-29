import { categoryOf } from './generator'
import { toNumber } from './numberTheory'
import { givenOf, type GuardError, type Puzzle, type ValidationResult } from './types'

/** Checks run before scoring: a refused submission doesn't use up the attempt. */
export function checkSubmission(puzzle: Puzzle, digits: number[]): GuardError | null {
  if (digits.length < puzzle.length) return 'incomplete'
  if (digits[0] === 0) return 'leading-zero'
  if (digits.length !== puzzle.length || !fromPool(digits, puzzle.tiles)) return 'not-from-pool'
  if (puzzle.variant === 'unfactor' && !isOneSwap(puzzle.tiles, digits)) return 'not-one-swap'
  if (puzzle.given && digits[puzzle.given.slot] !== puzzle.tiles[puzzle.given.tile])
    return 'not-from-pool'
  return null
}

/** Scores a submission that passed checkSubmission. */
export function validate(puzzle: Puzzle, digits: number[]): ValidationResult {
  const guard = checkSubmission(puzzle, digits)
  if (guard) throw new Error(`validate() called on a refused submission: ${guard}`)
  const category = categoryOf(puzzle)
  const n = toNumber(digits)
  return {
    isValid: category.test(n, puzzle.params),
    submittedNumber: n,
    ...category.explain(n, puzzle.params),
    tip: category.tip(n, puzzle.params, givenOf(puzzle)),
  }
}

function fromPool(digits: number[], tiles: number[]): boolean {
  const left = [...tiles]
  return digits.every((d) => {
    const i = left.indexOf(d)
    if (i < 0) return false
    left.splice(i, 1)
    return true
  })
}

/** Exactly two positions differ, and they hold each other's digits. */
export function isOneSwap(start: number[], digits: number[]): boolean {
  const diff = start.flatMap((d, i) => (d === digits[i] ? [] : [i]))
  if (diff.length !== 2) return false
  const [i, j] = diff as [number, number]
  return start[i] === digits[j] && start[j] === digits[i]
}
