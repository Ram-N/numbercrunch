import { beforeEach, describe, expect, it } from 'vitest'
import { lastDays } from '../history'
import { loadHistory, recordCompletion } from '../persistence'

describe('last 7 days', () => {
  beforeEach(() => localStorage.clear())

  it('lists the 7 days ending today, oldest first, across a month end', () => {
    const days = lastDays({ '2026-12-31': { score: 5, total: 5 }, '2027-01-02': { score: 3, total: 5 } }, '2027-01-03')
    expect(days.map((d) => d.date)).toEqual([
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
    ])
    expect(days.map((d) => d.result?.score ?? null)).toEqual([null, null, null, 5, null, 3, null])
  })

  it('a finished daily is saved to this device', () => {
    recordCompletion('2026-12-30', 4, 5)
    recordCompletion('2026-12-31', 5, 5)
    expect(loadHistory()).toEqual({ '2026-12-30': { score: 4, total: 5 }, '2026-12-31': { score: 5, total: 5 } })
  })
})
