import { describe, expect, it } from 'vitest'
import {
  boardDigits,
  isComplete,
  newBoard,
  placeDigit,
  placeTile,
  removeLast,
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

describe('board', () => {
  it('places tiles left to right and refuses a leading 0', () => {
    let b = newBoard(standard)
    const r = placeTile(standard, b, 0)
    expect(r.error).toBe('leading-zero')
    expect(r.at).toBe(0)
    b = placeTile(standard, b, 2).board
    b = placeTile(standard, b, 0).board
    b = placeTile(standard, b, 1).board
    expect(boardDigits(standard, b)).toEqual([1, 0, 3])
    expect(isComplete(b)).toBe(true)
    expect(placeTile(standard, b, 3).error).toBe('full')
  })

  it('ignores a tile already placed', () => {
    const b = placeTile(standard, newBoard(standard), 1).board
    expect(placeTile(standard, b, 1).board).toBe(b)
  })

  it('swaps, moves, takes back', () => {
    let b = newBoard(standard)
    for (const t of [2, 0, 1]) b = placeTile(standard, b, t).board // 1 0 3
    b = tapSlot(standard, b, 1).board
    b = tapSlot(standard, b, 2).board
    expect(boardDigits(standard, b)).toEqual([1, 3, 0])
    expect(tapSlot(standard, tapSlot(standard, b, 0).board, 2).error).toBe('leading-zero')
    b = tapSlot(standard, b, 2).board
    b = tapSlot(standard, b, 2).board
    expect(b.slots).toEqual([2, 1, null])
    b = tapSlot(standard, b, 0).board
    b = tapSlot(standard, b, 2).board // move into the empty slot
    expect(b.slots).toEqual([null, 1, 2])
  })

  it('backspace and keyboard digits', () => {
    let b = placeDigit(standard, newBoard(standard), 7).board
    b = placeDigit(standard, b, 9).board // not in the pool
    b = placeDigit(standard, b, 1).board
    expect(boardDigits(standard, b)).toEqual([7, 1])
    expect(boardDigits(standard, removeLast(standard, b))).toEqual([7])
  })

  it('Un-Factor starts full and only swaps', () => {
    let b = newBoard(unfactor)
    expect(boardDigits(unfactor, b)).toEqual([1, 0, 4, 7])
    b = tapSlot(unfactor, b, 2).board
    b = tapSlot(unfactor, b, 2).board
    expect(b.slots).toEqual([0, 1, 2, 3])
    expect(removeLast(unfactor, b)).toBe(b)
    expect(tapSlot(unfactor, tapSlot(unfactor, b, 0).board, 1).error).toBe('leading-zero')
    b = tapSlot(unfactor, tapSlot(unfactor, b, 2).board, 3).board
    expect(boardDigits(unfactor, b)).toEqual([1, 0, 7, 4])
  })
})
