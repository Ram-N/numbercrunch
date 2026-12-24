import { describe, expect, it } from 'vitest'
import { dateToSeed, mulberry32, todayUtc } from '../rng'

describe('rng', () => {
  it('gives the same sequence for the same date', () => {
    const a = mulberry32(dateToSeed('2026-12-23'))
    const b = mulberry32(dateToSeed('2026-12-23'))
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })

  it('gives different sequences for different dates', () => {
    expect(mulberry32(dateToSeed('2026-12-23'))()).not.toBe(mulberry32(dateToSeed('2026-12-24'))())
  })

  it('stays in [0, 1)', () => {
    const r = mulberry32(42)
    for (let i = 0; i < 1000; i++) {
      const x = r()
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(1)
    }
  })

  it('uses the UTC date', () => {
    expect(todayUtc(new Date('2026-12-23T23:30:00-05:00'))).toBe('2026-12-24')
  })
})
