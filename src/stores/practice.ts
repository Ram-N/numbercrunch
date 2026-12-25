import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { PRACTICE_SET_SIZE, practicePuzzle, practiceSet } from '@/engine/generator'
import { mulberry32, type Rand } from '@/engine/rng'
import type { Puzzle } from '@/engine/types'
import {
  loadPracticeSettings,
  loadPracticeStats,
  savePracticeSettings,
  savePracticeStats,
  type PracticeSettings,
  type PracticeStats,
  type RoundRecord,
} from '@/services/persistence'
import { categoryBreakdown } from './daily'
import { createRound, resultOf } from './round'

export type PracticePhase = 'setup' | 'playing' | 'revealed' | 'complete'

/** PRD §2: Timed Mode gives 20 seconds a puzzle. */
export const TIME_LIMIT_MS = 20_000

export const usePracticeStore = defineStore('practice', () => {
  const settings = ref<PracticeSettings>(loadPracticeSettings())
  const stats = ref<PracticeStats>(loadPracticeStats())
  /** Settings of the run in progress (the form can change for the next one). */
  const run = ref<PracticeSettings | null>(null)
  const puzzles = ref<Puzzle[]>([])
  const results = ref<(RoundRecord | null)[]>([])
  const current = ref(0)
  const finished = ref(false)
  const timeLeftMs = ref(TIME_LIMIT_MS)
  let rand: Rand = Math.random
  let seen = new Set<string>()
  let timer: ReturnType<typeof setInterval> | undefined

  const phase = computed<PracticePhase>(() => {
    if (!run.value) return 'setup'
    if (finished.value) return 'complete'
    return results.value[current.value] ? 'revealed' : 'playing'
  })
  const puzzle = computed(() => puzzles.value[current.value] ?? null)
  const record = computed(() => results.value[current.value] ?? null)
  const result = computed(() => resultOf(puzzle.value, record.value))
  const score = computed(() => results.value.filter((r) => r?.correct).length)
  const answered = computed(() => results.value.filter(Boolean).length)
  const elapsedMs = computed(() => results.value.reduce((sum, r) => sum + (r?.ms ?? 0), 0))
  const breakdown = computed(() => categoryBreakdown(puzzles.value, results.value))
  /** Marathon: the current run of correct answers. */
  const streak = computed(() => score.value)
  /** True when the next button ends the run. */
  const isLastRound = computed(() =>
    run.value?.marathon ? record.value?.correct === false : current.value === PRACTICE_SET_SIZE - 1,
  )
  /** Marathon best before this run, so the summary can tell a new best from a tie. */
  const bestBefore = ref(0)
  const best = computed(() => Math.max(bestBefore.value, run.value?.marathon ? score.value : 0))

  const round = createRound({
    puzzle: () => puzzle.value,
    canPlay: () => phase.value === 'playing',
    onSubmit(rec) {
      stopTimer()
      const next = [...results.value]
      next[current.value] = rec
      results.value = next
      stats.value = {
        ...stats.value,
        rounds: stats.value.rounds + 1,
        correct: stats.value.correct + (rec.correct ? 1 : 0),
      }
      if (run.value?.marathon) {
        const key = run.value.hard ? 'bestMarathonHard' : 'bestMarathon'
        stats.value = { ...stats.value, [key]: Math.max(stats.value[key], score.value) }
      }
      savePracticeStats(stats.value)
    },
  })

  function start() {
    run.value = { ...settings.value }
    savePracticeSettings(settings.value)
    bestBefore.value = run.value.hard ? stats.value.bestMarathonHard : stats.value.bestMarathon
    rand = mulberry32(Math.floor(Math.random() * 2 ** 32))
    seen = new Set()
    const opts = { category: run.value.category, hard: run.value.hard }
    puzzles.value = run.value.marathon
      ? [practicePuzzle(opts, 0, rand, seen)]
      : practiceSet(opts, rand)
    results.value = puzzles.value.map(() => null)
    current.value = 0
    finished.value = false
    beginRound()
  }

  function beginRound() {
    round.start()
    stopTimer()
    if (!run.value?.timed) return
    const deadline = Date.now() + TIME_LIMIT_MS
    timeLeftMs.value = TIME_LIMIT_MS
    timer = setInterval(() => {
      timeLeftMs.value = Math.max(0, deadline - Date.now())
      if (timeLeftMs.value === 0) round.expire() // onSubmit stops the timer
    }, 100)
  }

  function stopTimer() {
    clearInterval(timer)
    timer = undefined
  }

  function next() {
    if (phase.value !== 'revealed' || !run.value) return
    if (isLastRound.value) {
      finished.value = true
      return
    }
    current.value += 1
    if (run.value.marathon) {
      const opts = { category: run.value.category, hard: run.value.hard }
      puzzles.value = [...puzzles.value, practicePuzzle(opts, current.value, rand, seen)]
      results.value = [...results.value, null]
    }
    beginRound()
  }

  /** End a marathon now (counts as finished) or abandon a set. */
  function quit() {
    stopTimer()
    if (run.value?.marathon && answered.value > 0) finished.value = true
    else leave()
  }

  /** Back to the options screen. */
  function leave() {
    stopTimer()
    run.value = null
    finished.value = false
  }

  return {
    settings,
    stats,
    run,
    puzzles,
    results,
    current,
    timeLeftMs,
    phase,
    puzzle,
    record,
    result,
    score,
    answered,
    elapsedMs,
    breakdown,
    streak,
    isLastRound,
    best,
    bestBefore,
    ...round,
    start,
    next,
    quit,
    leave,
  }
})
