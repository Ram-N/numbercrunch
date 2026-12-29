import { describe, expect, it } from 'vitest'
import { CATEGORIES } from '../categories'
import { TRICK_MULTIPLIER } from '../categories/multiple'
import { rootRange } from '../categories/square'
import { mod } from '../numberTheory'

const { prime, multiple, square } = CATEGORIES

describe('explanations (PRD §6 examples)', () => {
  it('prime', () => {
    expect(prime.explain(147, {}).reason).toBe('147 is composite. Divisible by 3 (3 × 49 = 147).')
    expect(prime.explain(147, {}).smallestFactor).toBe(3)
    expect(prime.explain(137, {}).reason).toBe('137 is prime.')
  })

  it('multiple', () => {
    expect(multiple.explain(862, { divisor: 17, remainder: 0 }).reason).toBe(
      '862 ÷ 17 leaves a remainder of 12 (needed 0).',
    )
    expect(multiple.explain(868, { divisor: 7, remainder: 0 }).reason).toBe('868 = 7 × 124.')
    expect(multiple.explain(869, { divisor: 7, remainder: 1 }).reason).toBe('869 = 7 × 124 + 1.')
  })

  it('square', () => {
    expect(square.explain(624, {}).reason).toBe('624 is not a square. It is 1 away from 25² (625).')
    expect(square.explain(624, {}).nearestSquare).toBe(625)
    expect(square.explain(9801, {}).reason).toBe('9801 = 99².')
  })
})

describe('tips fit the number', () => {
  it('prime', () => {
    expect(prime.tip(146, {})).toMatch(/^Ending rule.*ends in 6/)
    expect(prime.tip(147, {})).toMatch(/^Digit-sum rule: 1 \+ 4 \+ 7 = 12/)
    expect(prime.tip(143, {})).toMatch(/√143 ≈ 11/)
  })

  it('multiple: rule divisors and peel-off', () => {
    expect(multiple.tip(862, { divisor: 17, remainder: 3 })).toBe(
      '17: peel off an easy multiple. 862 − 850 (17 × 50) = 12, and 12 ÷ 17 leaves 12.',
    )
    expect(multiple.tip(150, { divisor: 19, remainder: 3 })).toBe(
      '19: peel off an easy multiple. 150 ÷ 19 leaves 17.',
    )
    expect(multiple.tip(918, { divisor: 11 })).toMatch(/8 − 1 \+ 9 = 16, which leaves 5/)
    expect(918 % 11).toBe(5)
    expect(multiple.tip(1307, { divisor: 8 })).toMatch(/307 ÷ 8 leaves 3/)
  })

  it('every multiple tip states the true remainder', () => {
    for (const d of [8, 9, 11, 7, 13, 17, 19, 23])
      for (let n = 100; n < 2000; n += 37)
        expect(multiple.tip(n, { divisor: d, remainder: 1 })).toMatch(
          new RegExp(`leaves ${n % d}( when|\\.)`),
        )
  })

  it('last-digit tricks: n is a multiple of d exactly when a + m·b is (all n < 100,000)', () => {
    for (const [d, m] of Object.entries(TRICK_MULTIPLIER).map(
      ([d, m]) => [Number(d), m] as const,
    )) {
      const wrong: number[] = []
      for (let n = 10; n < 100_000; n++)
        if ((n % d === 0) !== (mod(Math.floor(n / 10) + m * (n % 10), d) === 0)) wrong.push(n)
      expect(wrong, `divisor ${d}`).toEqual([])
    }
  })

  it('trick chains work the example and reach the right verdict', () => {
    expect(multiple.tip(77311, { divisor: 19, remainder: 0 })).toBe(
      "19: take off the last digit, double it and add it to what's left. 77311 → 7731 + 2 = 7733 → 773 + 6 = 779 → 77 + 18 = 95 = 19 × 5, so 77311 is a multiple of 19.",
    )
    const wrong: string[] = []
    for (const d of Object.keys(TRICK_MULTIPLIER).map(Number))
      for (let n = 100; n < 99_999; n += 97) {
        const tip = multiple.tip(n, { divisor: d, remainder: 0 })
        if (!tip.endsWith(n % d === 0 ? `is a multiple of ${d}.` : `neither is ${n}.`))
          wrong.push(tip)
      }
    expect(wrong).toEqual([])
  })

  it('has a rule card for every divisor, standard and remainder', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const)
      for (const variant of ['standard', 'remainder'] as const)
        for (const group of multiple.paramGroups(difficulty, variant, 4))
          expect(multiple.rule(group[0]!, variant)).toMatch(new RegExp(`${group[0]!.divisor}`))
    expect(multiple.rule({ divisor: 19 }, 'standard')).toMatch(/double it and add it/)
  })

  it('last-digit-trick divisors: Medium and Hard, 3–4 digit answers only; never 3, 4 or 25', () => {
    const divisors = (d: 'easy' | 'medium' | 'hard', length: number) =>
      multiple.paramGroups(d, 'standard', length).map((g) => g[0]!.divisor)
    expect(divisors('medium', 3)).toEqual(expect.arrayContaining([7, 13, 17, 19, 23]))
    expect(divisors('hard', 4)).toContain(19)
    expect(divisors('hard', 5)).not.toContain(19)
    expect(divisors('easy', 3)).not.toContain(13)
    expect(divisors('hard', 5)).toEqual([6, 8, 9, 11, 12, 15, 18, 36])
    for (const d of ['easy', 'medium', 'hard'] as const)
      for (const len of [3, 4, 5])
        expect(divisors(d, len).filter((x) => [3, 4, 25].includes(x!))).toEqual([])
  })

  it('square', () => {
    expect(square.tip(623, {})).toMatch(/^Ending rule.*ends in 3/)
    expect(square.tip(624, {})).toMatch(/^Digital-root rule.*gives 3/)
  })
})

describe('SquareDance root range (first digit given)', () => {
  it('bounds the root', () => {
    expect(rootRange({ firstDigit: 7, length: 4 })).toEqual({ lo: 84, hi: 89 })
    expect(rootRange({ firstDigit: 1, length: 4 })).toEqual({ lo: 32, hi: 44 })
    expect(rootRange({ firstDigit: 9, length: 4 })).toEqual({ lo: 95, hi: 99 })
    expect(rootRange({ firstDigit: 1, length: 5 })).toEqual({ lo: 100, hi: 141 })
  })

  it('is exactly the roots of squares with that first digit', () => {
    for (const length of [4, 5])
      for (let d = 1; d <= 9; d++) {
        const { lo, hi } = rootRange({ firstDigit: d, length })
        const roots: number[] = []
        for (let r = 1; r * r < 10 ** length; r++) {
          const s = String(r * r)
          if (s.length === length && s[0] === String(d)) roots.push(r)
        }
        expect([lo, hi]).toEqual([roots[0], roots[roots.length - 1]])
      }
  })

  it('rule card and tip use it', () => {
    const g = { firstDigit: 7, length: 4 }
    expect(square.rule({}, 'standard', g)).toMatch(
      /root from 84 \(84² = 7056\) to 89 \(89² = 7921\)/,
    )
    expect(square.tip(7569, {}, g)).toMatch(
      /^7569 = 87²\. A 4-digit square starting with 7 has a root from 84/,
    )
    expect(square.tip(7596, {}, g)).toMatch(/Square those and match your tiles/)
  })
})
