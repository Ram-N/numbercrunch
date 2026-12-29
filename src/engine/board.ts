// The answer slots for one round: which tile sits in which slot. Pure, so the store stays thin.
import type { Puzzle } from './types'

export interface Board {
  /** Tile index per slot, or null when empty. */
  slots: (number | null)[]
  /** Un-Factor: slot picked for a swap. */
  selected: number | null
  /** Tray tile picked, waiting for a slot tap. */
  selectedTile: number | null
}

/** Refusals while arranging; none of them costs the attempt. */
export type MoveError = 'leading-zero' | 'full' | 'pick-tile' | 'locked'

export interface MoveResult {
  board: Board
  error?: MoveError
  /** Slot to shake. */
  at?: number
}

export function newBoard(puzzle: Puzzle): Board {
  // Un-Factor starts with every tile in place
  const slots: (number | null)[] =
    puzzle.variant === 'unfactor'
      ? puzzle.tiles.map((_, i) => i)
      : Array.from({ length: puzzle.length }, () => null)
  if (puzzle.given) slots[puzzle.given.slot] = puzzle.given.tile
  return { slots, selected: null, selectedTile: null }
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

const settled = (slots: (number | null)[]): Board => ({ slots, selected: null, selectedTile: null })

/** The given slot (a digit placed for the player) never changes. */
export const isLocked = (puzzle: Puzzle, slot: number) => puzzle.given?.slot === slot

/** Put a tray tile in a slot; a tile already there goes back to the tray. */
export function dropTile(puzzle: Puzzle, board: Board, tile: number, slot: number): MoveResult {
  if (puzzle.variant === 'unfactor' || usedTiles(board).has(tile)) return { board }
  if (isLocked(puzzle, slot)) return { board, error: 'locked', at: slot }
  const slots = [...board.slots]
  slots[slot] = tile
  if (zeroFirst(puzzle, slots)) return { board, error: 'leading-zero', at: slot }
  return { board: settled(slots) }
}

/** Move a placed tile to another slot, swapping with any tile there. */
export function moveSlot(puzzle: Puzzle, board: Board, from: number, to: number): MoveResult {
  if (from === to || board.slots[from] === null) return { board: { ...board, selected: null } }
  if (isLocked(puzzle, from) || isLocked(puzzle, to))
    return {
      board: { ...board, selected: null },
      error: 'locked',
      at: isLocked(puzzle, from) ? from : to,
    }
  const slots = [...board.slots]
  ;[slots[from], slots[to]] = [slots[to]!, slots[from]!]
  if (zeroFirst(puzzle, slots))
    return { board: { ...board, selected: null }, error: 'leading-zero', at: 0 }
  return { board: settled(slots) }
}

/** Send a placed tile back to the tray (not in Un-Factor: its tiles never leave the slots). */
export function clearSlot(puzzle: Puzzle, board: Board, slot: number): Board {
  if (puzzle.variant === 'unfactor' || isLocked(puzzle, slot)) return board
  const slots = [...board.slots]
  slots[slot] = null
  return settled(slots)
}

/** Tap a tray tile: pick it (tap again to drop the pick). */
export function selectTile(puzzle: Puzzle, board: Board, tile: number): Board {
  if (puzzle.variant === 'unfactor' || usedTiles(board).has(tile)) return board
  return { ...board, selected: null, selectedTile: board.selectedTile === tile ? null : tile }
}

/**
 * Tap a slot. With a tile picked: it goes here. Otherwise a filled slot sends its tile back.
 * Un-Factor: tap one slot, then another, to swap them.
 */
export function tapSlot(puzzle: Puzzle, board: Board, slot: number): MoveResult {
  if (puzzle.variant === 'unfactor') {
    const sel = board.selected
    if (sel === null) return { board: { ...board, selected: slot } }
    return moveSlot(puzzle, board, sel, slot)
  }
  if (isLocked(puzzle, slot)) return { board, error: 'locked', at: slot }
  if (board.selectedTile !== null) return dropTile(puzzle, board, board.selectedTile, slot)
  if (board.slots[slot] !== null) return { board: clearSlot(puzzle, board, slot) }
  return { board, error: 'pick-tile', at: slot }
}

/** Keyboard digit: the first unused tile showing it goes to the first empty slot. */
export function placeDigit(puzzle: Puzzle, board: Board, digit: number): MoveResult {
  const used = usedTiles(board)
  const tile = puzzle.tiles.findIndex((d, i) => d === digit && !used.has(i))
  if (tile < 0 || puzzle.variant === 'unfactor') return { board }
  const at = board.slots.indexOf(null)
  if (at < 0) return { board, error: 'full' }
  return dropTile(puzzle, board, tile, at)
}

/** Backspace: take back the last filled slot (not in Un-Factor). */
export function removeLast(puzzle: Puzzle, board: Board): Board {
  const last = board.slots.map((t, i) => t !== null && !isLocked(puzzle, i)).lastIndexOf(true)
  return last < 0 ? board : clearSlot(puzzle, board, last)
}
