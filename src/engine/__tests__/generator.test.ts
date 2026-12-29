import { describe, expect, it } from 'vitest'
import { CATEGORIES } from '../categories'
import { RULES } from '../difficulty'
import { DAILY_DIFFICULTIES, dailySet, generatePuzzle } from '../generator'
import { mulberry32 } from '../rng'
import { givenOf, type CategoryId, type Difficulty, type Puzzle } from '../types'
import { expectedSolutions } from './bruteForce'

function datesFrom(start: string, days: number): string[] {
  const d0 = new Date(`${start}T00:00:00Z`).getTime()
  return Array.from({ length: days }, (_, i) =>
    new Date(d0 + i * 86_400_000).toISOString().slice(0, 10),
  )
}

/** Everything wrong with a puzzle, checked against brute force; empty when it's sound. */
function problems(p: Puzzle, cap: number | null = RULES[p.difficulty].cap): string[] {
  const out: string[] = []
  const { solutions, candidates } = expectedSolutions(p)
  if (p.validSolutions.join() !== solutions.join())
    out.push(`solutions ${p.validSolutions} ≠ brute force ${solutions}`)
  if (solutions.length === 0) out.push('no solutions')
  if (solutions.length >= candidates) out.push('every arrangement passes')
  if (cap !== null && solutions.length > cap) out.push(`${solutions.length} solutions > cap ${cap}`)

  const rules = RULES[p.difficulty]
  const shapes = p.variant === 'unfactor' ? rules.swapShapes : rules.shapes
  if (!shapes.some(([pool, len]) => pool === p.tiles.length && len === p.length))
    out.push('shape not allowed')
  const counts = new Map<number, number>()
  for (const d of p.tiles) counts.set(d, (counts.get(d) ?? 0) + 1)
  if (Math.max(...counts.values()) > rules.maxRepeat) out.push('too many repeated digits')

  if (p.variant === 'unfactor') {
    if (p.tiles[0] === 0) out.push('start has a leading zero')
    if (CATEGORIES[p.category].test(Number(p.tiles.join('')), p.params))
      out.push('start already valid')
  }
  return out.map((m) => `${p.id}: ${m}`)
}

describe('dailySet', () => {
  const dates = datesFrom('2026-12-20', 90)

  it('is the same for the same date', () => {
    expect(dailySet('2026-12-23')).toEqual(dailySet('2026-12-23'))
    expect(dailySet('2026-12-23')).not.toEqual(dailySet('2026-12-24'))
  })

  it('has 5 rounds E E M M H: 1 PrimeLocation (standard, 3-digit), 2 MultipleChoice, 2 SquareDance', () => {
    for (const date of dates) {
      const set = dailySet(date)
      expect(set.map((p) => p.difficulty)).toEqual(DAILY_DIFFICULTIES)
      const count = (c: CategoryId) => set.filter((p) => p.category === c).length
      expect([count('prime'), count('multiple'), count('square')]).toEqual([1, 2, 2])
      expect(set.find((p) => p.category === 'prime')).toMatchObject({
        variant: 'standard',
        length: 3,
      })
      expect(set[0]!.category === 'square' && set[1]!.category === 'square').toBe(false)
    }
  })

  it('moves the PrimeLocation round around: Easy, Medium and Hard all happen', () => {
    const levels = new Set(
      dates.map((d) => dailySet(d).find((p) => p.category === 'prime')!.difficulty),
    )
    expect([...levels].sort()).toEqual(['easy', 'hard', 'medium'])
  })

  it('4+ digit SquareDance gives its first digit; 3-digit squares do not', () => {
    const rand = mulberry32(21)
    const squares = [
      ...dates.flatMap((d) => dailySet(d)),
      ...(['medium', 'hard'] as const).flatMap((d) =>
        Array.from({ length: 40 }, () => generatePuzzle('square', d, rand)),
      ),
    ].filter((p) => p.category === 'square')
    const wrong = squares.filter((p) => {
      if (p.length < 4) return p.given !== undefined
      const d = p.given ? p.tiles[p.given.tile] : undefined
      return (
        p.given?.slot !== 0 ||
        !p.id.endsWith(`:g${d}`) ||
        !p.validSolutions.every((n) => String(n)[0] === String(d)) ||
        !CATEGORIES.square
          .prompt(p.params, p.variant, p.length, givenOf(p))
          .endsWith(`starting with ${d}`)
      )
    })
    expect(wrong.map((p) => p.id)).toEqual([])
    expect(squares.some((p) => p.given)).toBe(true)
  })

  it('PrimeLocation answers are always 3 digits, daily or Practice', () => {
    const rand = mulberry32(13)
    const primes = [
      ...dates.flatMap((d) => dailySet(d)),
      ...(['easy', 'medium', 'hard'] as const).flatMap((d) =>
        Array.from({ length: 20 }, () => generatePuzzle('prime', d, rand)),
      ),
    ].filter((p) => p.category === 'prime')
    expect(primes.filter((p) => p.length !== 3).map((p) => p.id)).toEqual([])
  })

  it('every puzzle matches brute force and the caps (90 days)', () => {
    expect(dates.flatMap((date) => dailySet(date).flatMap((p) => problems(p)))).toEqual([])
  })

  it('never repeats an answer within a day (90 days)', () => {
    const repeats = dates.filter((date) => {
      const answers = dailySet(date).flatMap((p) => p.validSolutions)
      return new Set(answers).size !== answers.length
    })
    expect(repeats).toEqual([])
  })

  it('shows each daily variant over a season (Un-Factor is Practice-only)', () => {
    const variants = new Set(
      dates.flatMap((d) => dailySet(d).map((p) => `${p.category}:${p.variant}`)),
    )
    expect([...variants].sort()).toEqual([
      'multiple:remainder',
      'multiple:standard',
      'prime:standard',
      'square:standard',
    ])
  })

  it('is pinned for fixed dates (change deliberately)', () => {
    const pinned = ['2026-12-24', '2027-01-01', '2027-06-15'].map((d) =>
      dailySet(d).map((p) => `${p.id} → ${p.tiles.join('')} → ${p.validSolutions.join(',')}`),
    )
    expect(pinned).toMatchSnapshot()
  })
})

describe('generatePuzzle', () => {
  const combos: [CategoryId, Difficulty][] = (['prime', 'multiple', 'square'] as const).flatMap(
    (c) => (['easy', 'medium', 'hard'] as const).map((d) => [c, d] as [CategoryId, Difficulty]),
  )

  it.each(combos)('%s %s: every variant generates valid puzzles', (category, difficulty) => {
    const rand = mulberry32(7)
    const found = CATEGORIES[category]
      .variants(difficulty)
      .flatMap((variant) =>
        Array.from({ length: 15 }, () =>
          problems(generatePuzzle(category, difficulty, rand, { variant })),
        ).flat(),
      )
    expect(found).toEqual([])
  })

  it('Hard Mode cap of 2 holds on medium too', () => {
    const rand = mulberry32(11)
    const found = (['prime', 'multiple', 'square'] as const).flatMap((c) =>
      Array.from({ length: 10 }, () =>
        problems(generatePuzzle(c, 'medium', rand, { cap: 2 }), 2),
      ).flat(),
    )
    expect(found).toEqual([])
  })

  it('does not show an answer already in place', () => {
    const rand = mulberry32(3)
    const shownSolved = Array.from({ length: 200 }, () =>
      generatePuzzle('square', 'medium', rand, { variant: 'standard' }),
    ).filter(
      (p) => p.tiles.length === p.length && p.validSolutions.includes(Number(p.tiles.join(''))),
    )
    expect(shownSolved).toEqual([])
  })
})
