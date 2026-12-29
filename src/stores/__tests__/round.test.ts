import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Puzzle } from '@/engine/types'
import type { RoundRecord } from '@/services/persistence'
import { createRound, ROUND_TIME_CAP_MS } from '../round'

const puzzle: Puzzle = {
  id: 't',
  category: 'prime',
  variant: 'standard',
  difficulty: 'easy',
  params: {},
  tiles: [1, 3, 7],
  length: 3,
  validSolutions: [137, 173, 317, 371],
}

function setHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
  document.dispatchEvent(new Event('visibilitychange'))
}

function play(round: ReturnType<typeof createRound>) {
  ;[1, 3, 7].forEach((d) => round.typeDigit(d))
  round.submit()
}

describe('round clock', () => {
  afterEach(() => {
    setHidden(false)
    vi.useRealTimers()
  })

  it('counts only visible time, and caps a round at 5 minutes', () => {
    vi.useFakeTimers()
    const records: RoundRecord[] = []
    let locked = false
    const round = createRound({
      puzzle: () => puzzle,
      canPlay: () => !locked,
      onSubmit: (r) => records.push(r),
    })

    round.start()
    vi.advanceTimersByTime(10_000)
    setHidden(true)
    vi.advanceTimersByTime(3 * 3_600_000) // tab in the background for 3 hours
    setHidden(false)
    vi.advanceTimersByTime(5_000)
    play(round)
    expect(records[0]!.ms).toBe(15_000)

    round.start()
    vi.advanceTimersByTime(7 * 3_600_000) // left open on screen
    play(round)
    expect(records[1]!.ms).toBe(ROUND_TIME_CAP_MS)
    locked = true
  })
})
