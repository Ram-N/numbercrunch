// The answer slots for one round: which tile sits in which slot. Pure, so the store stays thin.
import type { Puzzle } from './types'

export interface Board {
  /** Tile index per slot, or null when empty. */
  slots: (number | null)[]
  /** Slot picked for a swap or move. */
  selected: number | null
}

/** Refusals while arranging; none of them costs the attempt. */
export type MoveError = 'leading-zero' | 'full'

export interface MoveResult {
  board: Board
  error?: MoveError
  /** Slot to shake. */
  at?: number
}

export function newBoard(puzzle: Puzzle): Board {
  // Un-Factor starts with every tile in place
  const slots =
    puzzle.variant === 'unfactor'
      ? puzzle.tiles.map((_, i) => i)
      : Array.from({ length: puzzle.length }, () => null)
  return { slots, selected: null }
}

export function boardDigits(puzzle: Puzzle, board: Board): number[] {
  return board.slots.flatMap((t) => (t === null ? [] : [puzzle.tiles[t]!]))
}

export function isComplete(board: Board): boolean {
  return board.slots.every((t) => t !== null)
}

export function usedTiles(board: Board): Set<number> {
  return new Set(board.slots.filter((t): t is number => t !== null))
}

const zeroFirst = (puzzle: Puzzle, slots: (number | null)[]) =>
  slots[0] !== null && slots[0] !== undefined && puzzle.tiles[slots[0]] === 0

/** Tap a pool tile: it goes to the first empty slot. */
export function placeTile(puzzle: Puzzle, board: Board, tile: number): MoveResult {
  if (usedTiles(board).has(tile)) return { board }
  const at = board.slots.indexOf(null)
  if (at < 0) return { board, error: 'full' }
  const slots = [...board.slots]
  slots[at] = tile
  if (zeroFirst(puzzle, slots)) return { board, error: 'leading-zero', at }
  return { board: { slots, selected: null } }
}

/** Tap a slot: select it; tap another to swap (or move into an empty one); tap again to take it back. */
export function tapSlot(puzzle: Puzzle, board: Board, slot: number): MoveResult {
  const sel = board.selected
  if (sel === null) {
    if (board.slots[slot] === null) return { board }
    return { board: { ...board, selected: slot } }
  }
  if (sel === slot) {
    // Un-Factor tiles never leave the slots
    if (puzzle.variant === 'unfactor') return { board: { ...board, selected: null } }
    const slots = [...board.slots]
    slots[slot] = null
    return { board: { slots, selected: null } }
  }
  const slots = [...board.slots]
  ;[slots[sel], slots[slot]] = [slots[slot]!, slots[sel]!]
  if (zeroFirst(puzzle, slots))
    return { board: { ...board, selected: null }, error: 'leading-zero', at: 0 }
  return { board: { slots, selected: null } }
}

/** Backspace: take back the last filled slot (not in Un-Factor). */
export function removeLast(puzzle: Puzzle, board: Board): Board {
  if (puzzle.variant === 'unfactor') return board
  const slots = [...board.slots]
  for (let i = slots.length - 1; i >= 0; i--)
    if (slots[i] !== null) {
      slots[i] = null
      break
    }
  return { slots, selected: null }
}

/** Keyboard digit: place the first unused tile showing it. */
export function placeDigit(puzzle: Puzzle, board: Board, digit: number): MoveResult {
  const used = usedTiles(board)
  const tile = puzzle.tiles.findIndex((d, i) => d === digit && !used.has(i))
  if (tile < 0 || puzzle.variant === 'unfactor') return { board }
  return placeTile(puzzle, board, tile)
}
