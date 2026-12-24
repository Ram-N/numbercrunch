import { describe, expect, it } from 'vitest'
import { arrangements, digitPools, oneSwapNeighbours } from '../arrange'
import { digitalRoot, isPrime, isqrt, isSquare, mod, smallestFactor } from '../numberTheory'

describe('numberTheory', () => {
  it('isPrime and smallestFactor agree with trial division below 100,000', () => {
    const primes: boolean[] = []
    const factors: number[] = []
    const expectedPrimes: boolean[] = []
    const expectedFactors: number[] = []
    for (let n = 2; n < 100_000; n++) {
      let f = n
      for (let i = 2; i * i <= n; i++)
        if (n % i === 0) {
          f = i
          break
        }
      primes.push(isPrime(n))
      factors.push(smallestFactor(n))
      expectedPrimes.push(f === n)
      expectedFactors.push(f)
    }
    expect(primes).toEqual(expectedPrimes)
    expect(factors).toEqual(expectedFactors)
    expect([isPrime(0), isPrime(1)]).toEqual([false, false])
  })

  it('falls back to trial division above the sieve', () => {
    expect(isPrime(100_003)).toBe(true)
    expect(smallestFactor(100_001)).toBe(11)
  })

  it('isqrt and isSquare are exact', () => {
    for (let r = 2; r < 320; r++) {
      expect(isqrt(r * r)).toBe(r)
      expect(isqrt(r * r - 1)).toBe(r - 1)
      expect(isSquare(r * r)).toBe(true)
      expect(isSquare(r * r - 1)).toBe(false)
    }
  })

  it('digitalRoot and mod', () => {
    expect(digitalRoot(9801)).toBe(9)
    expect(digitalRoot(624)).toBe(3)
    expect(mod(-3, 11)).toBe(8)
  })
})

describe('arrange', () => {
  it('lists distinct arrangements without leading zeros', () => {
    expect(arrangements([1, 0, 2], 3)).toEqual([102, 120, 201, 210])
    expect(arrangements([1, 1, 4], 3)).toEqual([114, 141, 411])
    expect(arrangements([1, 2, 3, 4], 3)).toHaveLength(24)
  })

  it('one swap skips equal digits and leading zeros', () => {
    expect(oneSwapNeighbours([1, 0, 3]).map((d) => d.join(''))).toEqual(['301', '130'])
    expect(oneSwapNeighbours([1, 1, 4]).map((d) => d.join(''))).toEqual(['411', '141'])
  })

  it('counts digit pools', () => {
    expect(digitPools(5, 1)).toHaveLength(252)
    expect(digitPools(5, 2)).toHaveLength(1452)
    expect(digitPools(4, 2)).toHaveLength(615)
  })
})
