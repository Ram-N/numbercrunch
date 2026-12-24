// Distinct numbers formed from a multiset of digit tiles.

/** Every distinct `length`-digit number using each tile at most once, no leading zero. Ascending. */
export function arrangements(tiles: number[], length: number): number[] {
  const sorted = [...tiles].sort((a, b) => a - b)
  const used = sorted.map(() => false)
  const out: number[] = []
  const walk = (depth: number, value: number) => {
    if (depth === length) {
      out.push(value)
      return
    }
    for (let i = 0; i < sorted.length; i++) {
      if (used[i]) continue
      // Equal tiles are interchangeable: only the first unused copy starts a branch
      if (i > 0 && sorted[i] === sorted[i - 1] && !used[i - 1]) continue
      const d = sorted[i]!
      if (depth === 0 && d === 0) continue
      used[i] = true
      walk(depth + 1, value * 10 + d)
      used[i] = false
    }
  }
  walk(0, 0)
  return out
}

/** Every arrangement reachable by swapping two tiles with different digits; skips leading zeros. */
export function oneSwapNeighbours(digits: number[]): number[][] {
  const out: number[][] = []
  const seen = new Set<string>()
  for (let i = 0; i < digits.length; i++) {
    for (let j = i + 1; j < digits.length; j++) {
      if (digits[i] === digits[j]) continue
      const next = [...digits]
      next[i] = digits[j]!
      next[j] = digits[i]!
      if (next[0] === 0) continue
      const key = next.join('')
      if (seen.has(key)) continue
      seen.add(key)
      out.push(next)
    }
  }
  return out
}

/** Sorted multisets of `size` digits (0–9) with no digit more than `maxRepeat` times. */
export function digitPools(size: number, maxRepeat: number): number[][] {
  const out: number[][] = []
  const walk = (start: number, pool: number[]) => {
    if (pool.length === size) {
      out.push([...pool])
      return
    }
    for (let d = start; d <= 9; d++) {
      if (pool.filter((x) => x === d).length >= maxRepeat) continue
      pool.push(d)
      walk(d, pool)
      pool.pop()
    }
  }
  walk(0, [])
  return out
}
