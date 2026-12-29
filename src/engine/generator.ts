import { arrangements } from './arrange'
import { catalogue, type Entry } from './catalogue'
import { CATEGORIES, type Category } from './categories'
import { RULES } from './difficulty'
import { toNumber } from './numberTheory'
import { dateToSeed, mulberry32, pick, shuffle, type Rand } from './rng'
import type { CategoryId, Difficulty, Puzzle, Variant } from './types'

export interface PuzzleOptions {
  variant?: Variant
  /** Variants not to pick (the daily leaves out Un-Factor). */
  exclude?: Variant[]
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
  const variant =
    options.variant ??
    pick(
      rand,
      category.variants(difficulty).filter((v) => !options.exclude?.includes(v)),
    )
  const cap = options.cap ?? rules.cap
  const maxLength = category.maxLength ?? Infinity
  const shapes = (variant === 'unfactor' ? rules.swapShapes : rules.shapes).filter(
    ([, length]) => length <= maxLength,
  )

  // Random shape, then random parameter group, then random params: the first config with puzzles wins
  for (const [pool, length] of shuffle(rand, shapes)) {
    for (const group of shuffle(rand, category.paramGroups(difficulty, variant, length))) {
      for (const params of shuffle(rand, group)) {
        const config = { category, variant, params, pool, length, maxRepeat: rules.maxRepeat }
        const fits = catalogue(config).filter((e) => cap === null || e.solutions.length <= cap)
        if (fits.length === 0) continue
        const locks = length >= (category.givesFirstDigitFrom ?? Infinity)
        const found = locks
          ? lockFirstDigit(rand, fits, length)
          : { entry: pick(rand, fits), digit: undefined }
        if (!found) continue
        const { entry, digit } = found
        const tiles = entry.start ?? displayOrder(rand, entry, length)
        return {
          id: [
            categoryId,
            variant,
            category.paramKey(params),
            entry.pool.join(''),
            length,
            ...(entry.start ? [entry.start.join('')] : []),
            ...(digit !== undefined ? [`g${digit}`] : []),
          ].join(':'),
          category: categoryId,
          variant,
          difficulty,
          params,
          tiles,
          length,
          validSolutions: entry.solutions,
          ...(digit !== undefined ? { given: { slot: 0, tile: tiles.indexOf(digit) } } : {}),
        }
      }
    }
  }
  throw new Error(`No ${difficulty} ${categoryId} ${variant} puzzle with cap ${cap}`)
}

/**
 * Picks a pool and a first digit to give away: the first digit of one of its answers. The answers
 * shrink to those starting with it; it must still leave a choice (not every arrangement left passes).
 */
function lockFirstDigit(
  rand: Rand,
  fits: Entry[],
  length: number,
): { entry: Entry; digit: number } | null {
  for (const entry of shuffle(rand, fits)) {
    const firsts = [...new Set(entry.solutions.map((n) => Number(String(n)[0])))]
    for (const digit of shuffle(rand, firsts)) {
      const solutions = entry.solutions.filter((n) => Number(String(n)[0]) === digit)
      const options = arrangements(entry.pool, length).filter((n) => Number(String(n)[0]) === digit)
      if (solutions.length < options.length) return { entry: { ...entry, solutions }, digit }
    }
  }
  return null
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

// 5 rounds, always Easy, Easy, Medium, Medium, Hard (Ram, 2026-12-25; the PRD had 8).
// 1 PrimeLocation, 2 MultipleChoice, 2 SquareDance, shuffled across those slots each day (Ram, 2026-12-28).
export const DAILY_DIFFICULTIES: Difficulty[] = ['easy', 'easy', 'medium', 'medium', 'hard']
export const DAILY_MIX: CategoryId[] = ['prime', 'multiple', 'multiple', 'square', 'square']
/** Un-Factor is Practice-only: with 3 tiles there are only 3 swaps to try. */
const DAILY_OPTIONS: PuzzleOptions = { exclude: ['unfactor'] }

/** Categories for rounds 1–5: the mix in random order. */
function dailyOrder(rand: Rand): CategoryId[] {
  let order: CategoryId[]
  // Easy squares are scarce: at most one SquareDance in rounds 1–2
  do order = shuffle(rand, DAILY_MIX)
  while (order[0] === 'square' && order[1] === 'square')
  return order
}

/** The Daily Puzzle for a UTC date string (YYYY-MM-DD). Same date → same 5 puzzles. */
export function dailySet(date: string): Puzzle[] {
  const rand = mulberry32(dateToSeed(date))
  const seen = new Set<string>()
  return dailyOrder(rand).map((id, i) =>
    freshPuzzle(id, DAILY_DIFFICULTIES[i]!, rand, DAILY_OPTIONS, seen),
  )
}

/**
 * A puzzle new to this set or run: not one already played, and no valid answer shared with an
 * earlier round (two squares both answering 361 waste a round). Gives up after 5 tries.
 */
function freshPuzzle(
  category: CategoryId,
  difficulty: Difficulty,
  rand: Rand,
  options: PuzzleOptions,
  seen: Set<string>,
): Puzzle {
  const repeats = (p: Puzzle) => seen.has(p.id) || p.validSolutions.some((n) => seen.has(`=${n}`))
  let puzzle = generatePuzzle(category, difficulty, rand, options)
  for (let tries = 0; tries < 5 && repeats(puzzle); tries++)
    puzzle = generatePuzzle(category, difficulty, rand, options)
  seen.add(puzzle.id)
  for (const n of puzzle.validSolutions) seen.add(`=${n}`)
  return puzzle
}

export function categoryOf(puzzle: Puzzle): Category {
  return CATEGORIES[puzzle.category]
}

// ── Practice (PRD §2): unlimited, random, never touches the daily streak ──────

export interface PracticeOptions {
  /** Category Focus; null mixes them like the daily. */
  category: CategoryId | null
  /** Hard Mode: Medium/Hard only, at most 2 valid answers. */
  hard: boolean
}

/** A practice set is as long as the daily. */
export const PRACTICE_SET_SIZE = DAILY_DIFFICULTIES.length

/** Round index → difficulty: the daily ramp (E E M M H, then Hard on), or M M M H H … in Hard Mode. */
export function practiceDifficulty(index: number, hard: boolean): Difficulty {
  if (hard) return index < 3 ? 'medium' : 'hard'
  return DAILY_DIFFICULTIES[index] ?? 'hard'
}

/**
 * One practice puzzle for round `index`. Marathon calls this round by round; `seen` carries what this
 * run has played (see freshPuzzle).
 */
export function practicePuzzle(
  options: PracticeOptions,
  index: number,
  rand: Rand,
  seen = new Set<string>(),
): Puzzle {
  // Marathon without a focus: any category, evenly
  const category = options.category ?? pick(rand, Object.keys(CATEGORIES) as CategoryId[])
  const difficulty = practiceDifficulty(index, options.hard)
  return freshPuzzle(category, difficulty, rand, options.hard ? { cap: 2 } : {}, seen)
}

/** A practice set (5): focused, or ordered like the daily (Un-Factor can appear here). */
export function practiceSet(options: PracticeOptions, rand: Rand): Puzzle[] {
  const order = options.category
    ? DAILY_DIFFICULTIES.map(() => options.category!)
    : dailyOrder(rand)
  const seen = new Set<string>()
  return order.map((category, i) => practicePuzzle({ ...options, category }, i, rand, seen))
}
