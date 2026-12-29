import { digitalRoot, isqrt, isSquare } from '../numberTheory'
import type { Given } from '../types'
import type { Category } from './types'

const ENDINGS = 'Squares end in 0, 1, 4, 5, 6 or 9.'

/** Roots of the squares with this first digit and length: 7 and 4 digits → 84 to 89 (7056 to 7921). */
export function rootRange({ firstDigit, length }: Given): { lo: number; hi: number } {
  const min = firstDigit * 10 ** (length - 1)
  const max = (firstDigit + 1) * 10 ** (length - 1) - 1
  return { lo: isqrt(min - 1) + 1, hi: isqrt(max) }
}

function rangeText(g: Given): string {
  const { lo, hi } = rootRange(g)
  return `A ${g.length}-digit square starting with ${g.firstDigit} has a root from ${lo} (${lo}² = ${lo * lo}) to ${hi} (${hi}² = ${hi * hi})`
}

export const square: Category = {
  id: 'square',
  name: 'SquareDance',
  variants: () => ['standard'],
  paramGroups: () => [[{}]],
  paramKey: () => '-',
  test: (n) => isSquare(n),
  // 4+ digits: the first digit is placed for the player, so they can estimate the root instead of
  // trying every arrangement (Ram, 2026-12-28)
  givesFirstDigitFrom: 4,
  rule: (_params, _variant, given) =>
    given
      ? `${rangeText(given)}. Square the numbers in between and look for one your tiles can make. ${ENDINGS}`
      : `${ENDINGS} A 5 ending is always 25; a 0 ending is always 00. Add the digits until one is left: squares give 1, 4, 7 or 9.`,

  explain(n) {
    const r = isqrt(n)
    if (r * r === n) return { reason: `${n} = ${r}².`, nearestSquare: n }
    const below = r * r
    const above = (r + 1) * (r + 1)
    const [root, sq] = n - below <= above - n ? [r, below] : [r + 1, above]
    const gap = Math.abs(n - sq)
    return {
      reason: `${n} is not a square. It is ${gap} away from ${root}² (${sq}).`,
      nearestSquare: sq,
    }
  },

  tip(n, _params, given) {
    if (given) {
      const r = isqrt(n)
      return r * r === n
        ? `${n} = ${r}². ${rangeText(given)}, so those were the only roots to try.`
        : `${rangeText(given)}. Square those and match your tiles: it's quicker than trying every order.`
    }
    const last = n % 10
    if ([2, 3, 7, 8].includes(last))
      return `Ending rule: perfect squares never end in 2, 3, 7 or 8. ${n} ends in ${last}.`
    const root = digitalRoot(n)
    if (![1, 4, 7, 9].includes(root))
      return `Digital-root rule: keep adding the digits until one is left. Squares give 1, 4, 7 or 9; ${n} gives ${root}.`
    return 'Ending rule: perfect squares never end in 2, 3, 7 or 8, and their digital root is 1, 4, 7 or 9.'
  },

  prompt: (_params, _variant, length, given) =>
    `Make a ${length}-digit perfect square${given ? ` starting with ${given.firstDigit}` : ''}`,
}
