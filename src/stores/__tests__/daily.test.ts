import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useDailyStore } from '../daily'

async function freshStore() {
  setActivePinia(createPinia())
  const store = useDailyStore()
  await store.init()
  return store
}

/** Puts the round's first valid answer on the board. */
function solve(store: ReturnType<typeof useDailyStore>) {
  const p = store.puzzle!
  const target = String(p.validSolutions[0]).split('').map(Number)
  if (p.variant === 'unfactor') {
    const [a, b] = p.tiles.flatMap((d, i) => (d === target[i] ? [] : [i]))
    store.tapSlotAt(a!)
    store.tapSlotAt(b!)
  } else target.slice(p.given ? 1 : 0).forEach((d) => store.typeDigit(d)) // a given first digit is already placed
}

describe('daily store', () => {
  beforeEach(() => localStorage.clear())

  it('refuses an incomplete answer without using the attempt', async () => {
    const store = await freshStore()
    store.submit()
    expect(store.nudge?.text).toMatch(/Place all/)
    expect(store.phase).toBe('playing')
  })

  it('keeps a submitted round locked after a reload, and ignores a double submit', async () => {
    let store = await freshStore()
    solve(store)
    store.submit()
    store.submit()
    expect(store.answered).toBe(1)
    expect(store.phase).toBe('revealed')

    store = await freshStore()
    expect(store.phase).toBe('revealed')
    expect(store.result?.isValid).toBe(true)
    store.typeDigit(1)
    expect(store.answered).toBe(1)
  })

  it('records whether the Rule Card was opened, without changing the score', async () => {
    const store = await freshStore()
    store.toggleRule()
    store.toggleRule()
    solve(store)
    store.submit()
    expect(store.results[0]).toMatchObject({ correct: true, ruleCard: true })
    store.next()
    expect(store.ruleOpen).toBe(false)
    solve(store)
    store.submit()
    expect(store.results[1]?.ruleCard).toBe(false)
  })

  it('plays all 5 rounds to the summary and records the streak once', async () => {
    const store = await freshStore()
    for (let i = 0; i < 5; i++) {
      solve(store)
      store.submit()
      store.next()
    }
    expect(store.phase).toBe('complete')
    expect(store.score).toBe(5)
    expect(store.breakdown.map((b) => `${b.correct}/${b.total}`)).toEqual(['1/1', '2/2', '2/2'])
    expect(store.stats).toMatchObject({ streak: 1, played: 1, perfect: 1 })
  })
})
