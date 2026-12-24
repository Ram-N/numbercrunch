import { digitsOf, digitSum, mod } from '../numberTheory'
import type { Params } from '../types'
import type { Category } from './types'

// Easy/medium divisors all have a rule students learn; hard adds ones checked by subtraction.
const RULE_DIVISORS = [3, 4, 6, 8, 9, 11, 12, 25]
const HARD_DIVISORS = [...RULE_DIVISORS, 7, 13, 17, 19]

function divisorOf(p: Params): number {
  if (!p.divisor) throw new Error('multiple needs a divisor')
  return p.divisor
}

const pad = (n: number, width: number) => String(n).padStart(width, '0')

/** Alternating digit sum from the right; n leaves the same remainder by 11. */
function alternating(n: number): { expr: string; value: number } {
  const ds = digitsOf(n).reverse()
  const value = ds.reduce((acc, d, i) => (i % 2 === 0 ? acc + d : acc - d), 0)
  const expr = ds.map((d, i) => (i === 0 ? `${d}` : `${i % 2 === 0 ? '+' : '−'} ${d}`)).join(' ')
  return { expr, value }
}

function ruleTip(n: number, d: number): string {
  const sum = digitSum(n)
  switch (d) {
    case 3:
    case 9:
      return `${d}: add the digits. ${digitsOf(n).join(' + ')} = ${sum}, which leaves ${sum % d} when divided by ${d}, and so does ${n}.`
    case 4:
      return `4: only the last two digits matter. ${pad(n % 100, 2)} ÷ 4 leaves ${(n % 100) % 4}.`
    case 8:
      return `8: only the last three digits matter. ${pad(n % 1000, 3)} ÷ 8 leaves ${(n % 1000) % 8}.`
    case 25:
      return `25: only the last two digits matter; multiples end in 00, 25, 50 or 75. ${pad(n % 100, 2)} ÷ 25 leaves ${(n % 100) % 25}.`
    case 6:
      return `6 = 2 × 3: a multiple of 6 is even and its digit sum is a multiple of 3. ${n} ends in ${n % 10}; its digit sum is ${sum}.`
    case 12:
      return `12 = 3 × 4: digit sum a multiple of 3 (${sum}) and last two digits a multiple of 4 (${pad(n % 100, 2)}).`
    case 11: {
      const { expr, value } = alternating(n)
      return `11: alternate adding and subtracting digits from the right. ${expr} = ${value}, which leaves ${mod(value, 11)} when divided by 11, and so does ${n}.`
    }
    default: {
      // No digit rule: peel off a multiple of ten lots of d
      const tens = Math.floor(n / (d * 10)) * 10
      const rest = n - d * tens
      const peel = tens > 0 ? `${n} − ${d * tens} (${d} × ${tens}) = ${rest}, and ` : ''
      return `${d}: peel off an easy multiple. ${peel}${rest} ÷ ${d} leaves ${rest % d}.`
    }
  }
}

export const multiple: Category = {
  id: 'multiple',
  name: 'MultipleChoice',
  variants: (difficulty) => (difficulty === 'easy' ? ['standard'] : ['standard', 'remainder']),

  paramGroups(difficulty, variant) {
    const divisors = difficulty === 'hard' ? HARD_DIVISORS : RULE_DIVISORS
    return divisors.map((divisor) =>
      variant === 'remainder'
        ? Array.from({ length: divisor - 1 }, (_, i) => ({ divisor, remainder: i + 1 }))
        : [{ divisor, remainder: 0 }],
    )
  },

  paramKey: (p) => `${divisorOf(p)}r${p.remainder ?? 0}`,
  test: (n, p) => n % divisorOf(p) === (p.remainder ?? 0),

  explain(n, p) {
    const d = divisorOf(p)
    const want = p.remainder ?? 0
    const q = Math.floor(n / d)
    const r = n % d
    if (r === want)
      return {
        reason: r === 0 ? `${n} = ${d} × ${q}.` : `${n} = ${d} × ${q} + ${r}.`,
        remainder: r,
      }
    return { reason: `${n} ÷ ${d} leaves a remainder of ${r} (needed ${want}).`, remainder: r }
  },

  tip: (n, p) => ruleTip(n, divisorOf(p)),

  prompt(p, variant, length) {
    const d = divisorOf(p)
    return variant === 'remainder'
      ? `Make a ${length}-digit number that leaves ${p.remainder} when divided by ${d}`
      : `Make a ${length}-digit multiple of ${d}`
  },
}
