import { describe, expect, it } from 'vitest'
import { CATEGORIES } from '../categories'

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
    expect(multiple.tip(862, { divisor: 17 })).toBe(
      '17: peel off an easy multiple. 862 − 850 (17 × 50) = 12, and 12 ÷ 17 leaves 12.',
    )
    expect(multiple.tip(150, { divisor: 19 })).toBe(
      '19: peel off an easy multiple. 150 ÷ 19 leaves 17.',
    )
    expect(multiple.tip(918, { divisor: 11 })).toMatch(/8 − 1 \+ 9 = 16, which leaves 5/)
    expect(918 % 11).toBe(5)
    expect(multiple.tip(1307, { divisor: 4 })).toMatch(/07 ÷ 4 leaves 3/)
  })

  it('every multiple tip states the true remainder', () => {
    for (const d of [3, 4, 8, 9, 11, 25, 7, 13, 17, 19])
      for (let n = 100; n < 2000; n += 37)
        expect(multiple.tip(n, { divisor: d })).toMatch(new RegExp(`leaves ${n % d}( when|\\.)`))
  })

  it('square', () => {
    expect(square.tip(623, {})).toMatch(/^Ending rule.*ends in 3/)
    expect(square.tip(624, {})).toMatch(/^Digital-root rule.*gives 3/)
  })
})
