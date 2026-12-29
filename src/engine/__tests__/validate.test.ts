import { describe, expect, it } from 'vitest'
import { dailySet } from '../generator'
import { shareOptions } from '../share'
import type { Puzzle } from '../types'
import { checkSubmission, isOneSwap, validate } from '../validate'

const standard: Puzzle = {
  id: 'prime:standard:-:0137:3',
  category: 'prime',
  variant: 'standard',
  difficulty: 'easy',
  params: {},
  tiles: [7, 0, 1, 3],
  length: 3,
  validSolutions: [], // unused by checkSubmission/validate
}
const unfactor: Puzzle = {
  id: 'prime:unfactor:-:1347:4:1437',
  category: 'prime',
  variant: 'unfactor',
  difficulty: 'medium',
  params: {},
  tiles: [1, 4, 3, 7],
  length: 4,
  validSolutions: [],
}

describe('checkSubmission', () => {
  it('refuses incomplete, leading zero and foreign digits', () => {
    expect(checkSubmission(standard, [1, 3])).toBe('incomplete')
    expect(checkSubmission(standard, [0, 1, 3])).toBe('leading-zero')
    expect(checkSubmission(standard, [1, 1, 3])).toBe('not-from-pool')
    expect(checkSubmission(standard, [1, 3, 7])).toBeNull()
  })

  it('Un-Factor needs exactly one swap', () => {
    expect(checkSubmission(unfactor, [1, 4, 3, 7])).toBe('not-one-swap')
    expect(checkSubmission(unfactor, [4, 1, 7, 3])).toBe('not-one-swap')
    expect(checkSubmission(unfactor, [1, 7, 3, 4])).toBeNull()
    expect(isOneSwap([1, 1, 4], [1, 1, 4])).toBe(false)
  })
})

describe('checkSubmission with a given digit', () => {
  it('refuses an answer that moved it', () => {
    const p: Puzzle = {
      ...standard,
      category: 'square',
      tiles: [9, 5, 6, 7],
      length: 4,
      given: { slot: 0, tile: 3 },
    }
    expect(checkSubmission(p, [7, 5, 6, 9])).toBeNull()
    expect(checkSubmission(p, [9, 5, 6, 7])).toBe('not-from-pool')
  })
})

describe('validate', () => {
  it('scores with the explanation and a tip', () => {
    const r = validate(standard, [1, 3, 7])
    expect(r).toMatchObject({ isValid: true, submittedNumber: 137, reason: '137 is prime.' })
    expect(r.tip).toBeTruthy()
    expect(() => validate(standard, [0, 1, 3])).toThrow('leading-zero')
  })

  it('agrees with validSolutions for every arrangement of the daily rounds', () => {
    for (const p of dailySet('2026-12-24')) {
      for (const n of p.validSolutions) {
        const digits = String(n).split('').map(Number)
        expect(checkSubmission(p, digits), p.id).toBeNull()
        expect(validate(p, digits).isValid, p.id).toBe(true)
      }
    }
  })
})

describe('shareOptions', () => {
  it('gives the score and a spoiler-free grid', () => {
    expect(shareOptions('2026-12-23', [true, true, true, false, true, true, false, true])).toEqual({
      game: 'numbercrunch',
      date: '2026-12-23',
      score: '6/8',
      grid: '🟩🟩🟩🟥🟩🟩🟥🟩',
      perfect: false,
      streak: 0,
    })
  })

  it('marks a perfect set and carries the streak', () => {
    const o = shareOptions('2026-12-23', [true, true], 3)
    expect(o.perfect).toBe(true)
    expect(o.streak).toBe(3)
  })
})
