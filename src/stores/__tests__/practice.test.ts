import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadStats } from '@/services/persistence'
import { TIME_LIMIT_MS, usePracticeStore } from '../practice'

type Store = ReturnType<typeof usePracticeStore>

function freshStore(settings: Partial<Store['settings']> = {}) {
  setActivePinia(createPinia())
  const store = usePracticeStore()
  store.settings = { ...store.settings, ...settings }
  store.start()
  return store
}

/** Puts the round's first valid answer (or a wrong one) on the board. */
function answer(store: Store, right = true) {
  const p = store.puzzle!
  const target = String(p.validSolutions[0]).split('').map(Number)
  if (p.variant === 'unfactor') {
    const [a, b] = p.tiles.flatMap((d, i) => (d === target[i] ? [] : [i]))
    if (right) {
      store.tapSlotAt(a!)
      store.tapSlotAt(b!)
    } else {
      // Some one-swap is wrong: try each until one isn't a solution
      for (let i = 0; i < p.length; i++)
        for (let j = i + 1; j < p.length; j++) {
          const t = [...p.tiles]
          ;[t[i], t[j]] = [t[j]!, t[i]!]
          if (t[0] !== 0 && t[i] !== t[j] && !p.validSolutions.includes(Number(t.join('')))) {
            store.tapSlotAt(i)
            store.tapSlotAt(j)
            return
          }
        }
    }
    return
  }
  // A given first digit is already placed: type the rest
  const skip = p.given ? 1 : 0
  if (right) return target.slice(skip).forEach((d) => store.typeDigit(d))
  const used: number[] = p.given ? [p.given.tile] : []
  const pickWrong = (prefix: number[]): number[] | null => {
    if (prefix.length === p.length)
      return p.validSolutions.includes(Number(prefix.join(''))) ? null : prefix
    for (let i = 0; i < p.tiles.length; i++) {
      if (used.includes(i) || (prefix.length === 0 && p.tiles[i] === 0)) continue
      used.push(i)
      const r = pickWrong([...prefix, p.tiles[i]!])
      used.pop()
      if (r) return r
    }
    return null
  }
  pickWrong(p.given ? [p.tiles[p.given.tile]!] : [])!.slice(skip).forEach((d) => store.typeDigit(d))
}

describe('practice store', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.useRealTimers())

  it('a set: 5 focused rounds to the summary, without touching the daily streak', () => {
    const store = freshStore({ category: 'square' })
    for (let i = 0; i < 5; i++) {
      answer(store)
      store.submit()
      store.next()
    }
    expect(store.phase).toBe('complete')
    expect(store.score).toBe(5)
    expect(new Set(store.puzzles.map((p) => p.category))).toEqual(new Set(['square']))
    expect(store.stats).toMatchObject({ rounds: 5, correct: 5 })
    expect(loadStats().played).toBe(0)
  })

  it('Marathon runs until the first miss and keeps the best', () => {
    const store = freshStore({ marathon: true })
    for (let i = 0; i < 3; i++) {
      answer(store)
      store.submit()
      expect(store.isLastRound).toBe(false)
      store.next()
    }
    answer(store, false)
    store.submit()
    expect(store.isLastRound).toBe(true)
    store.next()
    expect(store.phase).toBe('complete')
    expect(store.streak).toBe(3)
    expect(store.stats.bestMarathon).toBe(3)
    expect(store.puzzles).toHaveLength(4)

    // A second run that ties 3 is not a new best
    store.start()
    expect(store.bestBefore).toBe(3)
  })

  it('Hard Mode keeps its own marathon best', () => {
    const store = freshStore({ marathon: true, hard: true })
    answer(store)
    store.submit()
    expect(store.stats).toMatchObject({ bestMarathonHard: 1, bestMarathon: 0 })
    expect(store.puzzle!.difficulty).toBe('medium')
  })

  it('Timed Mode: the round locks as a miss after 20 s', () => {
    vi.useFakeTimers()
    const store = freshStore({ timed: true })
    store.typeDigit(store.puzzle!.tiles.find((d) => d !== 0)!)
    vi.advanceTimersByTime(TIME_LIMIT_MS - 500)
    expect(store.phase).toBe('playing')
    vi.advanceTimersByTime(600)
    expect(store.phase).toBe('revealed')
    expect(store.record).toMatchObject({ correct: false, timedOut: true })
    expect(store.result).toBeNull()
    store.next()
    expect(store.timeLeftMs).toBe(TIME_LIMIT_MS)
  })

  it('an answer stops the clock', () => {
    vi.useFakeTimers()
    const store = freshStore({ timed: true })
    answer(store)
    store.submit()
    vi.advanceTimersByTime(TIME_LIMIT_MS * 2)
    expect(store.record).toMatchObject({ correct: true })
    expect(store.record?.timedOut).toBeUndefined()
  })

  it('remembers the options; quitting a set goes back to them', () => {
    const store = freshStore({ category: 'prime', timed: true })
    store.quit()
    expect(store.phase).toBe('setup')
    setActivePinia(createPinia())
    expect(usePracticeStore().settings).toMatchObject({ category: 'prime', timed: true })
  })
})
