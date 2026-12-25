import { beforeEach, describe, expect, it } from 'vitest'
import { liveStreak, loadStats, previousDay, recordCompletion } from '../persistence'

describe('streaks', () => {
  beforeEach(() => localStorage.clear())

  it('previousDay crosses months and years in UTC', () => {
    expect(previousDay('2027-01-01')).toBe('2026-12-31')
    expect(previousDay('2027-03-01')).toBe('2027-02-28')
  })

  it('counts consecutive days once each, and resets after a gap', () => {
    recordCompletion('2026-12-22', 5, 8)
    recordCompletion('2026-12-23', 8, 8)
    expect(recordCompletion('2026-12-23', 8, 8)).toMatchObject({ streak: 2, played: 2, perfect: 1 })
    expect(recordCompletion('2026-12-25', 3, 8)).toMatchObject({
      streak: 1,
      longestStreak: 2,
      played: 3,
    })
  })

  it('shows a lapsed streak as 0 before today is played', () => {
    recordCompletion('2026-12-22', 5, 8)
    expect(liveStreak(loadStats(), '2026-12-23')).toBe(1)
    expect(liveStreak(loadStats(), '2026-12-24')).toBe(0)
  })
})
