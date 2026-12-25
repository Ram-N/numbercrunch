import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { CATEGORIES } from '@/engine/categories'
import { dailySet } from '@/engine/generator'
import { todayUtc } from '@/engine/rng'
import type { Puzzle } from '@/engine/types'
import {
  liveStreak,
  loadSession,
  loadStats,
  recordCompletion,
  saveSession,
  type PlayerStats,
  type RoundRecord,
} from '@/services/persistence'
import { numbercrunchAnswers, saveAttempt } from '@/services/gamesApi'
import { createRound, resultOf } from './round'

export type Phase = 'loading' | 'playing' | 'revealed' | 'complete'

export const useDailyStore = defineStore('daily', () => {
  const date = ref(todayUtc())
  const puzzles = shallowRef<Puzzle[]>([])
  const results = ref<(RoundRecord | null)[]>([])
  const current = ref(0)
  const stats = ref<PlayerStats>(loadStats())

  const phase = computed<Phase>(() => {
    if (puzzles.value.length === 0) return 'loading'
    if (current.value >= puzzles.value.length) return 'complete'
    return results.value[current.value] ? 'revealed' : 'playing'
  })
  const puzzle = computed(() => puzzles.value[current.value] ?? null)
  const record = computed(() => results.value[current.value] ?? null)
  const result = computed(() => resultOf(puzzle.value, record.value))
  const score = computed(() => results.value.filter((r) => r?.correct).length)
  const answered = computed(() => results.value.filter(Boolean).length)
  const elapsedMs = computed(() => results.value.reduce((sum, r) => sum + (r?.ms ?? 0), 0))
  const streak = computed(() => liveStreak(stats.value, date.value))
  const breakdown = computed(() => categoryBreakdown(puzzles.value, results.value))

  const round = createRound({
    puzzle: () => puzzle.value,
    canPlay: () => phase.value === 'playing',
    onSubmit(rec) {
      const next = [...results.value]
      next[current.value] = rec
      results.value = next
      // Saved before the feedback renders: a reload can't give a second attempt
      persist()
      if (answered.value === puzzles.value.length) {
        stats.value = recordCompletion(date.value, score.value, puzzles.value.length)
        void saveAttempt(date.value, numbercrunchAnswers(puzzles.value, results.value))
      }
    },
  })

  async function init() {
    date.value = todayUtc()
    const saved = loadSession(date.value)
    if (saved) {
      puzzles.value = saved.puzzles
      results.value = saved.results
      current.value = saved.current
      // A finished game re-sends (no-op if empty): covers a failed save or signing in after playing
      void saveAttempt(date.value, numbercrunchAnswers(puzzles.value, results.value))
    } else {
      // Let the page paint before the generator runs (up to ~1 s on a slow phone)
      await new Promise((r) => setTimeout(r, 0))
      puzzles.value = dailySet(date.value)
      results.value = puzzles.value.map(() => null)
      current.value = 0
      persist()
    }
    round.start()
  }

  function persist() {
    saveSession({
      version: 1,
      date: date.value,
      puzzles: puzzles.value,
      results: results.value,
      current: current.value,
    })
  }

  function next() {
    if (phase.value !== 'revealed') return
    current.value += 1
    persist()
    round.start()
  }

  return {
    date,
    puzzles,
    results,
    current,
    stats,
    phase,
    puzzle,
    record,
    result,
    score,
    answered,
    elapsedMs,
    streak,
    breakdown,
    ...round,
    init,
    next,
  }
})

/** Correct / total per category, in registry order. */
export function categoryBreakdown(puzzles: Puzzle[], results: (RoundRecord | null)[]) {
  return Object.values(CATEGORIES).map((c) => {
    const rounds = puzzles.flatMap((p, i) => (p.category === c.id ? [results[i]] : []))
    return { name: c.name, correct: rounds.filter((r) => r?.correct).length, total: rounds.length }
  })
}
