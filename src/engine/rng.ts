// Seeded PRNG for the daily set: same date string → same puzzles for every player.
// mulberry32 + dateToSeed are copied from DateGolf (challengeGenerator.ts); keep them identical.

export type Rand = () => number

export function mulberry32(seed: number): Rand {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function dateToSeed(dateStr: string): number {
  // Convert "YYYY-MM-DD" to a deterministic integer seed
  const digits = dateStr.replace(/-/g, '')
  let hash = 0
  for (let i = 0; i < digits.length; i++) {
    hash = Math.imul(31, hash) + digits.charCodeAt(i)
    hash |= 0
  }
  return hash
}

/** Today's daily-puzzle date. UTC, like the other EduGames dailies (rolls over at 05:30 IST). */
export function todayUtc(now = new Date()): string {
  return now.toISOString().slice(0, 10)
}

export function pick<T>(rand: Rand, items: readonly T[]): T {
  if (items.length === 0) throw new Error('pick from an empty list')
  return items[Math.floor(rand() * items.length)]!
}

/** Fisher–Yates on a copy. */
export function shuffle<T>(rand: Rand, items: readonly T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}
