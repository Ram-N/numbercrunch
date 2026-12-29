import { describe, expect, it } from 'vitest'
import {
  boardDigits,
  clearSlot,
  dropTile,
  isComplete,
  moveSlot,
  newBoard,
  placeDigit,
  removeLast,
  selectTile,
  tapSlot,
} from '../board'
import type { Puzzle } from '../types'

const standard: Puzzle = {
  id: 't',
  category: 'prime',
  variant: 'standard',
  difficulty: 'easy',
  params: {},
  tiles: [0, 3, 1, 7],
  length: 3,
  validSolutions: [],
}
const unfactor: Puzzle = { ...standard, variant: 'unfactor', tiles: [1, 0, 4, 7], length: 4 }

describe('board: tap a tile, then any slot', () => {
  it('places in the slot tapped, in any order', () => {
    let b = selectTile(standard, newBoard(standard), 3) // 7
    b = tapSlot(standard, b, 2).board
    expect(b.slots).toEqual([null, null, 3])
    expect(b.selectedTile).toBeNull()
    b = tapSlot(standard, selectTile(standard, b, 2), 0).board // 1
    expect(b.slots).toEqual([2, null, 3])
  })

  it('tapping a filled slot sends its tile back', () => {
    let b = tapSlot(standard, selectTile(standard, newBoard(standard), 1), 1).board
    b = tapSlot(standard, b, 1).board
    expect(b.slots).toEqual([null, null, null])
  })

  it('a picked tile replaces the one in the slot', () => {
    let b = dropTile(standard, newBoard(standard), 1, 1).board
    b = tapSlot(standard, selectTile(standard, b, 3), 1).board
    expect(b.slots).toEqual([null, 3, null])
  })

  it('tapping an empty slot with nothing picked asks for a tile', () => {
    const r = tapSlot(standard, newBoard(standard), 0)
    expect(r.error).toBe('pick-tile')
  })

  it('tapping the picked tile again drops the pick; used tiles cannot be picked', () => {
    let b = selectTile(standard, newBoard(standard), 1)
    expect(selectTile(standard, b, 1).selectedTile).toBeNull()
    b = tapSlot(standard, b, 0).board
    expect(selectTile(standard, b, 1)).toBe(b)
  })

  it('refuses a 0 in the first slot and keeps the pick', () => {
    const b = selectTile(standard, newBoard(standard), 0)
    const r = tapSlot(standard, b, 0)
    expect(r).toMatchObject({ error: 'leading-zero', at: 0 })
    expect(r.board.selectedTile).toBe(0)
    expect(tapSlot(standard, b, 1).board.slots).toEqual([null, 0, null])
  })
})

describe('board: drag', () => {
  it('drops a tray tile on any slot', () => {
    const b = dropTile(standard, newBoard(standard), 3, 1).board
    expect(b.slots).toEqual([null, 3, null])
    expect(dropTile(standard, newBoard(standard), 0, 0).error).toBe('leading-zero')
  })

  it('moves to an empty slot, swaps with a filled one', () => {
    let b = dropTile(standard, newBoard(standard), 2, 0).board // 1 _ _
    b = dropTile(standard, b, 1, 1).board // 1 3 _
    b = moveSlot(standard, b, 0, 2).board
    expect(b.slots).toEqual([null, 1, 2])
    b = moveSlot(standard, b, 1, 2).board
    expect(b.slots).toEqual([null, 2, 1])
  })

  it('refuses a move that puts 0 first', () => {
    const b = dropTile(standard, dropTile(standard, newBoard(standard), 2, 0).board, 0, 1).board // 1 0 _
    expect(moveSlot(standard, b, 1, 0).error).toBe('leading-zero')
  })

  it('dragging back to the tray clears the slot', () => {
    const b = dropTile(standard, newBoard(standard), 2, 1).board
    expect(clearSlot(standard, b, 1).slots).toEqual([null, null, null])
  })
})

describe('board: keyboard', () => {
  it('typed digits fill left to right; Backspace takes back the last', () => {
    let b = placeDigit(standard, newBoard(standard), 7).board
    b = placeDigit(standard, b, 9).board // not in the pool
    b = placeDigit(standard, b, 0).board
    expect(boardDigits(standard, b)).toEqual([7, 0])
    expect(placeDigit(standard, newBoard(standard), 0).error).toBe('leading-zero')
    expect(boardDigits(standard, removeLast(standard, b))).toEqual([7])
    b = placeDigit(standard, b, 1).board
    expect(isComplete(b)).toBe(true)
    expect(placeDigit(standard, b, 3).error).toBe('full')
  })

  it('fills the first gap when slots were filled out of order', () => {
    const b = dropTile(standard, newBoard(standard), 3, 0).board
    expect(placeDigit(standard, dropTile(standard, b, 1, 2).board, 1).board.slots).toEqual([
      3, 2, 1,
    ])
  })
})

describe('board: Un-Factor', () => {
  it('starts full and only swaps, by tap or drag', () => {
    let b = newBoard(unfactor)
    expect(boardDigits(unfactor, b)).toEqual([1, 0, 4, 7])
    b = tapSlot(unfactor, b, 2).board
    b = tapSlot(unfactor, b, 2).board
    expect(b.slots).toEqual([0, 1, 2, 3])
    expect(removeLast(unfactor, b)).toBe(b)
    expect(clearSlot(unfactor, b, 0)).toBe(b)
    expect(selectTile(unfactor, b, 0)).toBe(b)
    expect(tapSlot(unfactor, tapSlot(unfactor, b, 0).board, 1).error).toBe('leading-zero')
    b = tapSlot(unfactor, tapSlot(unfactor, b, 2).board, 3).board
    expect(boardDigits(unfactor, b)).toEqual([1, 0, 7, 4])
    expect(boardDigits(unfactor, moveSlot(unfactor, b, 3, 0).board)).toEqual([4, 0, 7, 1])
  })
})

describe('board: given first digit', () => {
  const given: Puzzle = {
    ...standard,
    category: 'square',
    tiles: [9, 5, 6, 7],
    length: 4,
    given: { slot: 0, tile: 3 },
  }

  it('starts with the given tile in place and keeps it there', () => {
    let b = newBoard(given)
    expect(b.slots).toEqual([3, null, null, null])
    expect(tapSlot(given, b, 0).error).toBe('locked')
    expect(tapSlot(given, selectTile(given, b, 0), 0).error).toBe('locked')
    expect(dropTile(given, b, 0, 0).error).toBe('locked')
    expect(clearSlot(given, b, 0)).toBe(b)
    b = dropTile(given, b, 1, 1).board // 7 5 _ _
    expect(moveSlot(given, b, 1, 0).error).toBe('locked')
    expect(boardDigits(given, removeLast(given, removeLast(given, b)))).toEqual([7])
    expect(boardDigits(given, newBoard(given))).toEqual([7])
  })

  it('typed digits fill around it', () => {
    let b = newBoard(given)
    for (const d of [5, 6, 9]) b = placeDigit(given, b, d).board
    expect(boardDigits(given, b)).toEqual([7, 5, 6, 9])
  })
})
