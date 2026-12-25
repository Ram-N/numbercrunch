import { afterEach, describe, expect, it, vi } from 'vitest'
import { dailySet } from '@/engine/generator'
import { GAME_ID, numbercrunchAnswers, saveAttempt } from '../gamesApi'
import type { RoundRecord } from '../persistence'

const puzzles = dailySet('2026-12-24')
const answered: RoundRecord[] = puzzles.map((p) => ({
  digits: String(p.validSolutions[0]).split('').map(Number),
  correct: true,
  ms: 1234.6,
  ruleCard: p.category === 'multiple',
}))

describe('numbercrunchAnswers', () => {
  it('sends the puzzle and the digits, with divisor/remainder only for multiples', () => {
    const answers = numbercrunchAnswers(puzzles, answered)
    expect(answers).toHaveLength(6)
    for (const [i, a] of answers.entries()) {
      const p = puzzles[i]!
      expect(a).toMatchObject({
        puzzle_id: p.id,
        category: p.category,
        tiles: p.tiles,
        length: p.length,
        ms: 1235,
      })
      expect('divisor' in a).toBe(p.category === 'multiple')
      expect(a.rule_card).toBe(p.category === 'multiple')
    }
  })

  it('sends nothing until every round is answered', () => {
    expect(numbercrunchAnswers(puzzles, [...answered.slice(0, 5), null])).toEqual([])
  })
})

describe('saveAttempt', () => {
  afterEach(() => {
    delete window.genwiseAuth
  })

  it('is a no-op without auth.js (guests, local dev)', async () => {
    await expect(saveAttempt('2026-12-24', [{}])).resolves.toBeUndefined()
  })

  it('records through genwiseAuth and swallows failures', async () => {
    const recordAttempt = vi
      .fn<(game: string, date: string, answers: unknown[]) => Promise<unknown>>()
      .mockRejectedValue(new Error('offline'))
    window.genwiseAuth = { recordAttempt }
    await saveAttempt('2026-12-24', [{ a: 1 }])
    expect(recordAttempt).toHaveBeenCalledWith(GAME_ID, '2026-12-24', [{ a: 1 }])
  })
})
