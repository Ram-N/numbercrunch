import { describe, expect, it } from 'vitest'
import { practiceDifficulty, practicePuzzle, practiceSet } from '../generator'
import { mulberry32 } from '../rng'
import { expectedSolutions } from './bruteForce'

describe('practice', () => {
  it('ramps like the daily, or Medium/Hard only in Hard Mode', () => {
    expect(Array.from({ length: 8 }, (_, i) => practiceDifficulty(i, false))).toEqual([
      'easy',
      'easy',
      'medium',
      'medium',
      'hard',
      'hard',
      'hard',
      'hard',
    ])
    expect(Array.from({ length: 5 }, (_, i) => practiceDifficulty(i, true))).toEqual([
      'medium',
      'medium',
      'medium',
      'hard',
      'hard',
    ])
  })

  it('Category Focus gives only that category; no focus orders like the daily', () => {
    const rand = mulberry32(5)
    for (const category of ['prime', 'multiple', 'square'] as const)
      expect(new Set(practiceSet({ category, hard: false }, rand).map((p) => p.category))).toEqual(
        new Set([category]),
      )
    const mixed = practiceSet({ category: null, hard: false }, rand)
      .map((p) => p.category)
      .sort()
    expect(mixed).toEqual(['multiple', 'multiple', 'prime', 'square', 'square'])
  })

  it('Hard Mode: no Easy rounds, at most 2 answers, all matching brute force', () => {
    const rand = mulberry32(9)
    const wrong: string[] = []
    for (let run = 0; run < 6; run++)
      for (const p of practiceSet({ category: null, hard: true }, rand)) {
        const { solutions } = expectedSolutions(p)
        if (
          p.difficulty === 'easy' ||
          p.validSolutions.length > 2 ||
          p.validSolutions.join() !== solutions.join()
        )
          wrong.push(p.id)
      }
    expect(wrong).toEqual([])
  })

  it('avoids repeating a puzzle within a run', () => {
    const rand = mulberry32(2)
    const seen = new Set<string>()
    const ids = Array.from(
      { length: 20 },
      (_, i) => practicePuzzle({ category: 'square', hard: false }, i, rand, seen).id,
    )
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('Un-Factor still appears in Practice, as a 3-tile swap', () => {
    const rand = mulberry32(4)
    const swaps = Array.from({ length: 30 }, () =>
      practicePuzzle({ category: 'prime', hard: true }, 4, rand),
    ).filter((p) => p.variant === 'unfactor')
    expect(swaps.length).toBeGreaterThan(0)
    expect(swaps.every((p) => p.tiles.length === 3 && p.length === 3)).toBe(true)
  })
})
