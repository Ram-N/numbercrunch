import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import {
  boardDigits,
  clearSlot,
  dropTile,
  moveSlot,
  newBoard,
  placeDigit,
  removeLast,
  selectTile,
  tapSlot,
  type Board,
  type MoveError,
  type MoveResult,
} from '@/engine/board'
import { CATEGORIES } from '@/engine/categories'
import { dailySet } from '@/engine/generator'
import { todayUtc } from '@/engine/rng'
import type { GuardError, Puzzle } from '@/engine/types'
import { checkSubmission, validate } from '@/engine/validate'
import {
  liveStreak,
  loadSession,
  loadStats,
  recordCompletion,
  saveSession,
  type PlayerStats,
  type RoundRecord,
} from '@/services/persistence'
import type { DragSource, DropTarget } from '@/composables/useTileDrag'

export type Phase = 'loading' | 'playing' | 'revealed' | 'complete'

const NUDGES: Record<GuardError | MoveError, (p: Puzzle) => string> = {
  incomplete: (p) => `Place all ${p.length} digits first`,
  'leading-zero': () => 'Cannot start with 0',
  'not-from-pool': () => 'Use the tiles in the tray',
  'not-one-swap': () => 'Swap exactly two tiles',
  full: () => 'All slots are full: tap a placed tile to send it back',
  'pick-tile': () => 'Pick a tile first, then tap a slot',
}

export const useDailyStore = defineStore('daily', () => {
  const date = ref(todayUtc())
  const puzzles = shallowRef<Puzzle[]>([])
  const results = ref<(RoundRecord | null)[]>([])
  const current = ref(0)
  const board = ref<Board>({ slots: [], selected: null, selectedTile: null })
  /** Bumped on every refusal so the same message re-triggers the shake. */
  const nudge = ref<{ text: string; at?: number; id: number } | null>(null)
  const stats = ref<PlayerStats>(loadStats())
  const ruleOpen = ref(false)
  let ruleSeen = false
  let roundStartedAt = Date.now()

  const phase = computed<Phase>(() => {
    if (puzzles.value.length === 0) return 'loading'
    if (current.value >= puzzles.value.length) return 'complete'
    return results.value[current.value] ? 'revealed' : 'playing'
  })
  const puzzle = computed(() => puzzles.value[current.value] ?? null)
  const record = computed(() => results.value[current.value] ?? null)
  const result = computed(() =>
    puzzle.value && record.value ? validate(puzzle.value, record.value.digits) : null,
  )
  const score = computed(() => results.value.filter((r) => r?.correct).length)
  const answered = computed(() => results.value.filter(Boolean).length)
  const elapsedMs = computed(() => results.value.reduce((sum, r) => sum + (r?.ms ?? 0), 0))
  const streak = computed(() => liveStreak(stats.value, date.value))
  const breakdown = computed(() =>
    Object.values(CATEGORIES).map((c) => {
      const rounds = puzzles.value.flatMap((p, i) =>
        p.category === c.id ? [results.value[i]] : [],
      )
      return {
        name: c.name,
        correct: rounds.filter((r) => r?.correct).length,
        total: rounds.length,
      }
    }),
  )

  async function init() {
    date.value = todayUtc()
    const saved = loadSession(date.value)
    if (saved) {
      puzzles.value = saved.puzzles
      results.value = saved.results
      current.value = saved.current
    } else {
      // Let the page paint before the generator runs (up to ~1 s on a slow phone)
      await new Promise((r) => setTimeout(r, 0))
      puzzles.value = dailySet(date.value)
      results.value = puzzles.value.map(() => null)
      current.value = 0
      persist()
    }
    startRound()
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

  function startRound() {
    if (puzzle.value) board.value = newBoard(puzzle.value)
    nudge.value = null
    ruleOpen.value = false
    ruleSeen = false
    roundStartedAt = Date.now()
  }

  function apply(move: MoveResult) {
    board.value = move.board
    if (move.error && puzzle.value) refuse(NUDGES[move.error](puzzle.value), move.at)
    else nudge.value = null
  }

  function refuse(text: string, at?: number) {
    nudge.value = { text, at, id: (nudge.value?.id ?? 0) + 1 }
  }

  const playing = () => phase.value === 'playing' && puzzle.value !== null

  function tapTile(tile: number) {
    if (!playing()) return
    board.value = selectTile(puzzle.value!, board.value, tile)
    nudge.value = null
  }
  /** Drag end: tray tile → slot, slot → slot (move or swap), slot → tray (send back). */
  function drop(source: DragSource, target: DropTarget) {
    if (!playing() || !target) return
    const p = puzzle.value!
    if (source.kind === 'tile' && target.kind === 'slot') apply(dropTile(p, board.value, source.index, target.index))
    else if (source.kind === 'slot' && target.kind === 'slot') apply(moveSlot(p, board.value, source.index, target.index))
    else if (source.kind === 'slot' && target.kind === 'tray') board.value = clearSlot(p, board.value, source.index)
  }
  function tapSlotAt(slot: number) {
    if (playing()) apply(tapSlot(puzzle.value!, board.value, slot))
  }
  function typeDigit(digit: number) {
    if (playing()) apply(placeDigit(puzzle.value!, board.value, digit))
  }
  function backspace() {
    if (playing()) board.value = removeLast(puzzle.value!, board.value)
  }
  function reset() {
    if (!playing()) return
    board.value = newBoard(puzzle.value!)
    nudge.value = null
  }

  function toggleRule() {
    if (!playing()) return
    ruleOpen.value = !ruleOpen.value
    if (ruleOpen.value) ruleSeen = true
  }

  function submit() {
    if (!playing()) return // also blocks a double submit: the round is already revealed
    const p = puzzle.value!
    const digits = boardDigits(p, board.value)
    const guard = checkSubmission(p, digits)
    if (guard) return refuse(NUDGES[guard](p), guard === 'leading-zero' ? 0 : undefined)
    const next = [...results.value]
    next[current.value] = {
      digits,
      correct: validate(p, digits).isValid,
      ms: Date.now() - roundStartedAt,
      ruleCard: ruleSeen,
    }
    results.value = next
    // Saved before the feedback renders: a reload can't give a second attempt
    persist()
    if (answered.value === puzzles.value.length)
      stats.value = recordCompletion(date.value, score.value, puzzles.value.length)
  }

  function next() {
    if (phase.value !== 'revealed') return
    current.value += 1
    persist()
    startRound()
  }

  return {
    date,
    puzzles,
    results,
    current,
    board,
    nudge,
    ruleOpen,
    phase,
    puzzle,
    record,
    result,
    score,
    answered,
    elapsedMs,
    streak,
    stats,
    breakdown,
    init,
    tapTile,
    tapSlotAt,
    drop,
    typeDigit,
    backspace,
    reset,
    toggleRule,
    submit,
    next,
  }
})
