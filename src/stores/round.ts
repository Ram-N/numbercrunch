// One round's arranging and submitting, shared by the Daily and Practice stores.
// Call inside a Pinia setup store and spread the result into its return value.
import { ref } from 'vue'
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
import type { GuardError, Puzzle } from '@/engine/types'
import { checkSubmission, validate } from '@/engine/validate'
import type { DragSource, DropTarget } from '@/composables/useTileDrag'
import type { RoundRecord } from '@/services/persistence'

const NUDGES: Record<GuardError | MoveError, (p: Puzzle) => string> = {
  incomplete: (p) => `Place all ${p.length} digits first`,
  'leading-zero': () => 'Cannot start with 0',
  'not-from-pool': () => 'Use the tiles in the tray',
  'not-one-swap': () => 'Swap exactly two tiles',
  full: () => 'All slots are full: tap a placed tile to send it back',
  'pick-tile': () => 'Pick a tile first, then tap a slot',
  locked: (p) => `The ${p.given ? p.tiles[p.given.tile] : ''} is placed for you`,
}

export interface RoundHooks {
  puzzle: () => Puzzle | null
  /** False once the round is answered (blocks double submits) or outside play. */
  canPlay: () => boolean
  /** Lock the round with this answer. Called once per round. */
  onSubmit: (record: RoundRecord) => void
}

/** A round counts at most this much time: past it the player has wandered off. */
export const ROUND_TIME_CAP_MS = 5 * 60_000

/**
 * Time spent on a round: runs only while the page is visible, capped at ROUND_TIME_CAP_MS.
 * (A tab left open for hours once showed 421 minutes for a 5-round game.)
 */
function roundClock() {
  let banked = 0
  let since: number | null = null
  const hidden = () => typeof document !== 'undefined' && document.hidden
  const pause = () => {
    if (since !== null) banked += Date.now() - since
    since = null
  }
  const resume = () => {
    if (since === null && !hidden()) since = Date.now()
  }
  if (typeof document !== 'undefined')
    document.addEventListener('visibilitychange', () => (hidden() ? pause() : resume()))
  return {
    restart() {
      banked = 0
      since = null
      resume()
    },
    elapsed: () => Math.min(banked + (since === null ? 0 : Date.now() - since), ROUND_TIME_CAP_MS),
  }
}

export function createRound(hooks: RoundHooks) {
  const board = ref<Board>({ slots: [], selected: null, selectedTile: null })
  /** Bumped on every refusal so the same message re-triggers the shake. */
  const nudge = ref<{ text: string; at?: number; id: number } | null>(null)
  const ruleOpen = ref(false)
  let ruleSeen = false
  const clock = roundClock()

  const active = () => (hooks.canPlay() ? hooks.puzzle() : null)

  function start() {
    const p = hooks.puzzle()
    if (p) board.value = newBoard(p)
    nudge.value = null
    ruleOpen.value = false
    ruleSeen = false
    clock.restart()
  }

  function refuse(text: string, at?: number) {
    nudge.value = { text, at, id: (nudge.value?.id ?? 0) + 1 }
  }

  function apply(p: Puzzle, move: MoveResult) {
    board.value = move.board
    if (move.error) refuse(NUDGES[move.error](p), move.at)
    else nudge.value = null
  }

  function tapTile(tile: number) {
    const p = active()
    if (!p) return
    board.value = selectTile(p, board.value, tile)
    nudge.value = null
  }
  /** Drag end: tray tile → slot, slot → slot (move or swap), slot → tray (send back). */
  function drop(source: DragSource, target: DropTarget) {
    const p = active()
    if (!p || !target) return
    if (source.kind === 'tile' && target.kind === 'slot')
      apply(p, dropTile(p, board.value, source.index, target.index))
    else if (source.kind === 'slot' && target.kind === 'slot')
      apply(p, moveSlot(p, board.value, source.index, target.index))
    else if (source.kind === 'slot' && target.kind === 'tray')
      board.value = clearSlot(p, board.value, source.index)
  }
  function tapSlotAt(slot: number) {
    const p = active()
    if (p) apply(p, tapSlot(p, board.value, slot))
  }
  function typeDigit(digit: number) {
    const p = active()
    if (p) apply(p, placeDigit(p, board.value, digit))
  }
  function backspace() {
    const p = active()
    if (p) board.value = removeLast(p, board.value)
  }
  function reset() {
    const p = active()
    if (!p) return
    board.value = newBoard(p)
    nudge.value = null
  }
  function toggleRule() {
    if (!active()) return
    ruleOpen.value = !ruleOpen.value
    if (ruleOpen.value) ruleSeen = true
  }

  function submit() {
    const p = active()
    if (!p) return
    const digits = boardDigits(p, board.value)
    const guard = checkSubmission(p, digits)
    if (guard) return refuse(NUDGES[guard](p), guard === 'leading-zero' ? 0 : undefined)
    hooks.onSubmit({
      digits,
      correct: validate(p, digits).isValid,
      ms: clock.elapsed(),
      ruleCard: ruleSeen,
    })
  }

  /** Time ran out: lock the round as a miss with whatever is on the board. */
  function expire() {
    const p = active()
    if (!p) return
    hooks.onSubmit({
      digits: boardDigits(p, board.value),
      correct: false,
      ms: clock.elapsed(),
      ruleCard: ruleSeen,
      timedOut: true,
    })
  }

  return {
    board,
    nudge,
    ruleOpen,
    start,
    tapTile,
    tapSlotAt,
    drop,
    typeDigit,
    backspace,
    reset,
    toggleRule,
    submit,
    expire,
  }
}

/** Scored result for a locked round; null for a time-out (the answer may be incomplete). */
export function resultOf(puzzle: Puzzle | null, record: RoundRecord | null) {
  return puzzle && record && !record.timedOut ? validate(puzzle, record.digits) : null
}

/** What RoundPlay.vue needs from a store (both the Daily and Practice stores provide it). */
export interface RoundState {
  puzzle: Puzzle | null
  phase: string
  board: Board
  nudge: { text: string; at?: number; id: number } | null
  ruleOpen: boolean
  record: RoundRecord | null
  result: ReturnType<typeof resultOf>
  tapTile(tile: number): void
  tapSlotAt(slot: number): void
  drop(source: DragSource, target: DropTarget): void
  typeDigit(digit: number): void
  backspace(): void
  reset(): void
  toggleRule(): void
  submit(): void
  next(): void
}
