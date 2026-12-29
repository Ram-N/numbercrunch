// Independent reference for tests: shares no code with the engine.
import type { Puzzle } from '../types'

function isPrimeSlow(n: number): boolean {
  if (n < 2) return false
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false
  return true
}

function isSquareSlow(n: number): boolean {
  let r = 0
  while (r * r < n) r++
  return r * r === n
}

export function passes(p: Puzzle, n: number): boolean {
  if (p.category === 'prime') return isPrimeSlow(n)
  if (p.category === 'square') return isSquareSlow(n)
  return n % p.params.divisor! === (p.params.remainder ?? 0)
}

/** All distinct numbers from `length` of the tiles (by index), no leading zero. */
export function allNumbers(tiles: number[], length: number): Set<number> {
  const out = new Set<number>()
  const walk = (used: number[], s: string) => {
    if (s.length === length) {
      if (s[0] !== '0') out.add(Number(s))
      return
    }
    tiles.forEach((d, i) => {
      if (!used.includes(i)) walk([...used, i], s + d)
    })
  }
  walk([], '')
  return out
}

export function swapNumbers(tiles: number[]): Set<number> {
  const out = new Set<number>()
  for (let i = 0; i < tiles.length; i++)
    for (let j = i + 1; j < tiles.length; j++) {
      if (tiles[i] === tiles[j]) continue
      const t = [...tiles]
      ;[t[i], t[j]] = [t[j]!, t[i]!]
      if (t[0] !== 0) out.add(Number(t.join('')))
    }
  return out
}

/** What the puzzle's validSolutions should be, by brute force. */
export function expectedSolutions(p: Puzzle): { solutions: number[]; candidates: number } {
  let candidates = p.variant === 'unfactor' ? swapNumbers(p.tiles) : allNumbers(p.tiles, p.length)
  if (p.given) {
    // The given tile sits in its slot: only arrangements with that digit there
    const d = String(p.tiles[p.given.tile])
    candidates = new Set([...candidates].filter((n) => String(n)[p.given!.slot] === d))
  }
  const solutions = [...candidates].filter((n) => passes(p, n)).sort((a, b) => a - b)
  return { solutions, candidates: candidates.size }
}
