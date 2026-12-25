import { catalogue, type Entry } from './catalogue'
import { CATEGORIES, type Category } from './categories'
import { RULES } from './difficulty'
import { toNumber } from './numberTheory'
import { dateToSeed, mulberry32, pick, shuffle, type Rand } from './rng'
import type { CategoryId, Difficulty, Puzzle, Variant } from './types'

export interface PuzzleOptions {
  variant?: Variant
  /** Overrides the difficulty's cap (Practice Hard Mode uses 2). */
  cap?: number
}

/** One puzzle. Deterministic for a given rand state. */
export function generatePuzzle(
  categoryId: CategoryId,
  difficulty: Difficulty,
  rand: Rand,
  options: PuzzleOptions = {},
): Puzzle {
  const category = CATEGORIES[categoryId]
  const rules = RULES[difficulty]
  const variant = options.variant ?? pick(rand, category.variants(difficulty))
  const cap = options.cap ?? rules.cap
  const shapes = variant === 'unfactor' ? rules.swapShapes : rules.shapes

  // Random shape, then random parameter group, then random params: the first config with puzzles wins
  for (const [pool, length] of shuffle(rand, shapes)) {
    for (const group of shuffle(rand, category.paramGroups(difficulty, variant, length))) {
      for (const params of shuffle(rand, group)) {
        const config = { category, variant, params, pool, length, maxRepeat: rules.maxRepeat }
        const fits = catalogue(config).filter((e) => cap === null || e.solutions.length <= cap)
        if (fits.length === 0) continue
        const entry = pick(rand, fits)
        return {
          id: [
            categoryId,
            variant,
            category.paramKey(params),
            entry.pool.join(''),
            length,
            ...(entry.start ? [entry.start.join('')] : []),
          ].join(':'),
          category: categoryId,
          variant,
          difficulty,
          params,
          tiles: entry.start ?? displayOrder(rand, entry, length),
          length,
          validSolutions: entry.solutions,
        }
      }
    }
  }
  throw new Error(`No ${difficulty} ${categoryId} ${variant} puzzle with cap ${cap}`)
}

/** Shuffled tiles; when they fill the slots, don't show an answer already in place. */
function displayOrder(rand: Rand, entry: Entry, length: number): number[] {
  let tiles = shuffle(rand, entry.pool)
  for (
    let i = 0;
    i < 10 && tiles.length === length && entry.solutions.includes(toNumber(tiles));
    i++
  )
    tiles = shuffle(rand, entry.pool)
  return tiles
}

// PRD §2–3: 8 rounds, Easy → Hard, 3 PrimeLocation / 3 MultipleChoice / 2 SquareDance
export const DAILY_DIFFICULTIES: Difficulty[] = [
  'easy',
  'easy',
  'medium',
  'medium',
  'medium',
  'hard',
  'hard',
  'hard',
]
export const DAILY_MIX: CategoryId[] = [
  'prime',
  'prime',
  'prime',
  'multiple',
  'multiple',
  'multiple',
  'square',
  'square',
]

/** The Daily Puzzle for a UTC date string (YYYY-MM-DD). Same date → same 8 puzzles. */
export function dailySet(date: string): Puzzle[] {
  const rand = mulberry32(dateToSeed(date))
  let order: CategoryId[]
  // Easy squares are scarce: at most one SquareDance in rounds 1–2
  do order = shuffle(rand, DAILY_MIX)
  while (order[0] === 'square' && order[1] === 'square')
  return order.map((id, i) => generatePuzzle(id, DAILY_DIFFICULTIES[i]!, rand))
}

export function categoryOf(puzzle: Puzzle): Category {
  return CATEGORIES[puzzle.category]
}

// ── Practice (PRD §2): unlimited, random, never touches the daily streak ──────

export interface PracticeOptions {
  /** Category Focus; null mixes them like the daily (3/3/2). */
  category: CategoryId | null
  /** Hard Mode: Medium/Hard only, at most 2 valid answers. */
  hard: boolean
}

export const PRACTICE_SET_SIZE = 8

/** Round index → difficulty: the daily ramp (E E M M M H H …), or M M M H H … in Hard Mode. */
export function practiceDifficulty(index: number, hard: boolean): Difficulty {
  if (hard) return index < 3 ? 'medium' : 'hard'
  return index < 2 ? 'easy' : index < 5 ? 'medium' : 'hard'
}

/**
 * One practice puzzle for round `index`. Marathon calls this round by round; `seen` holds puzzle ids
 * already played this run, avoided while other puzzles exist.
 */
export function practicePuzzle(options: PracticeOptions, index: number, rand: Rand, seen = new Set<string>()): Puzzle {
  const category = options.category ?? pick(rand, DAILY_MIX)
  const difficulty = practiceDifficulty(index, options.hard)
  const opts = options.hard ? { cap: 2 } : {}
  let puzzle = generatePuzzle(category, difficulty, rand, opts)
  for (let tries = 0; tries < 5 && seen.has(puzzle.id); tries++) puzzle = generatePuzzle(category, difficulty, rand, opts)
  seen.add(puzzle.id)
  return puzzle
}

/** A practice set of 8: focused, or the daily mix in random order. */
export function practiceSet(options: PracticeOptions, rand: Rand): Puzzle[] {
  const order = options.category ? DAILY_MIX.map(() => options.category!) : shuffle(rand, DAILY_MIX)
  const seen = new Set<string>()
  return order.map((category, i) => practicePuzzle({ ...options, category }, i, rand, seen))
}
