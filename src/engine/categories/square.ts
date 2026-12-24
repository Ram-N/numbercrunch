import { digitalRoot, isqrt, isSquare } from '../numberTheory'
import type { Category } from './types'

export const square: Category = {
  id: 'square',
  name: 'SquareDance',
  variants: () => ['standard'],
  paramGroups: () => [[{}]],
  paramKey: () => '-',
  test: (n) => isSquare(n),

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

  tip(n) {
    const last = n % 10
    if ([2, 3, 7, 8].includes(last))
      return `Ending rule: perfect squares never end in 2, 3, 7 or 8. ${n} ends in ${last}.`
    const root = digitalRoot(n)
    if (![1, 4, 7, 9].includes(root))
      return `Digital-root rule: keep adding the digits until one is left. Squares give 1, 4, 7 or 9; ${n} gives ${root}.`
    return 'Ending rule: perfect squares never end in 2, 3, 7 or 8, and their digital root is 1, 4, 7 or 9.'
  },

  prompt: (_params, _variant, length) => `Make a ${length}-digit perfect square`,
}
