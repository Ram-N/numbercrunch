// Every candidate puzzle for one config, found by enumerating all digit pools (at most 1,452).
// The generator picks from these, so it can never fail or loop when a config has puzzles.
import { arrangements, digitPools, oneSwapNeighbours } from './arrange'
import type { Category } from './categories'
import { toNumber } from './numberTheory'
import type { Params, Variant } from './types'

export interface Entry {
  /** Sorted tiles. */
  pool: number[]
  /** Un-Factor only: the starting arrangement (fails the test). */
  start?: number[]
  /** Ascending. */
  solutions: number[]
}

export interface Config {
  category: Category
  variant: Variant
  params: Params
  pool: number
  length: number
  maxRepeat: number
}

const cache = new Map<string, Entry[]>()

export function catalogue(c: Config): Entry[] {
  const key = [
    c.category.id,
    c.variant,
    c.category.paramKey(c.params),
    c.pool,
    c.length,
    c.maxRepeat,
  ].join('|')
  let entries = cache.get(key)
  if (!entries) {
    entries = c.variant === 'unfactor' ? swapEntries(c) : standardEntries(c)
    cache.set(key, entries)
  }
  return entries
}

function standardEntries(c: Config): Entry[] {
  const out: Entry[] = []
  for (const pool of digitPools(c.pool, c.maxRepeat)) {
    const all = arrangements(pool, c.length)
    const solutions = all.filter((n) => c.category.test(n, c.params))
    if (solutions.length > 0 && solutions.length < all.length) out.push({ pool, solutions })
  }
  return out
}

function swapEntries(c: Config): Entry[] {
  if (c.pool !== c.length) throw new Error('Un-Factor needs pool = length')
  const out: Entry[] = []
  for (const pool of digitPools(c.pool, c.maxRepeat)) {
    for (const n of arrangements(pool, c.length)) {
      if (c.category.test(n, c.params)) continue
      const reachable = oneSwapNeighbours(String(n).split('').map(Number)).map(toNumber)
      const solutions = reachable.filter((m) => c.category.test(m, c.params)).sort((a, b) => a - b)
      if (solutions.length > 0 && solutions.length < reachable.length)
        out.push({ pool, start: String(n).split('').map(Number), solutions })
    }
  }
  return out
}
