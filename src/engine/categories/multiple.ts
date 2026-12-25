import { digitsOf, digitSum, mod } from '../numberTheory'
import type { Params } from '../types'
import type { Category } from './types'

// Divisors with a digit rule (sums, last digits): every difficulty and length.
const RULE_DIVISORS = [3, 4, 6, 8, 9, 11, 12, 15, 18, 25, 36]
// Checked with a last-digit trick instead: Hard only, and only for 3–4 digit answers (Ram, 2026-12-24).
const TRICK_DIVISORS = [7, 13, 17, 19, 23]
const TRICK_MAX_LENGTH = 4

/**
 * Last-digit tricks: n = 10a + b is a multiple of d exactly when a + m·b is (tested in categories.test).
 * They keep divisibility, not the remainder, so Remainder Target rounds use peel-off instead.
 */
export const TRICK_MULTIPLIER: Record<number, number> = { 7: -2, 13: 4, 17: -5, 19: 2, 23: 7 }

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

/** The trick applied to n until under 100, e.g. 77311 → 7731 + 2 = 7733 → … → 95 = 19 × 5. */
function trickChain(n: number, d: number, m: number): string {
  const steps = [`${n}`]
  let x = n
  while (x >= 100) {
    const a = Math.floor(x / 10)
    const y = a + m * (x % 10)
    steps.push(`${a} ${m < 0 ? '−' : '+'} ${Math.abs(m * (x % 10))} = ${y}`)
    x = Math.abs(y) // the sign doesn't change divisibility
  }
  const end =
    x % d === 0
      ? `= ${d} × ${x / d}, so ${n} is a multiple of ${d}`
      : `is not a multiple of ${d}, so neither is ${n}`
  return `${steps.join(' → ')} ${end}.`
}

function trickRule(d: number, m: number): string {
  const how = m === 2 ? 'double it' : `multiply it by ${Math.abs(m)}`
  return `take off the last digit, ${how} and ${m < 0 ? 'subtract it from' : 'add it to'} what's left`
}

function ruleTip(n: number, d: number, remainder: number): string {
  const m = TRICK_MULTIPLIER[d]
  if (m !== undefined && remainder === 0) return `${d}: ${trickRule(d, m)}. ${trickChain(n, d, m)}`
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
    case 15:
      return `15 = 3 × 5: ends in 0 or 5 and the digit sum is a multiple of 3. ${n} ends in ${n % 10}; its digit sum is ${sum}.`
    case 18:
      return `18 = 2 × 9: even and the digit sum is a multiple of 9. ${n} ends in ${n % 10}; its digit sum is ${sum}.`
    case 36:
      return `36 = 4 × 9: last two digits a multiple of 4 (${pad(n % 100, 2)}) and digit sum a multiple of 9 (${sum}).`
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

const combined = (remainder: boolean, rule: string) =>
  remainder ? `${rule} For a remainder: find the nearest multiple below and subtract.` : rule

const RULE_CARD: Record<number, (remainder: boolean) => string> = {
  3: (r) =>
    r
      ? 'A number leaves the same remainder by 3 as its digit sum does.'
      : 'Rule for 3: the digit sum is a multiple of 3.',
  9: (r) =>
    r
      ? 'A number leaves the same remainder by 9 as its digit sum does.'
      : 'Rule for 9: the digit sum is a multiple of 9.',
  4: (r) =>
    r
      ? "Only the last two digits matter: their remainder by 4 is the number's."
      : 'Rule for 4: the last two digits make a multiple of 4.',
  8: (r) =>
    r
      ? "Only the last three digits matter: their remainder by 8 is the number's."
      : 'Rule for 8: the last three digits make a multiple of 8.',
  25: (r) =>
    r
      ? "Only the last two digits matter: their remainder by 25 is the number's."
      : 'Rule for 25: it ends in 00, 25, 50 or 75.',
  6: (r) => combined(r, 'Rule for 6 = 2 × 3: even, and the digit sum is a multiple of 3.'),
  12: (r) =>
    combined(
      r,
      'Rule for 12 = 3 × 4: the digit sum is a multiple of 3 and the last two digits a multiple of 4.',
    ),
  15: (r) =>
    combined(r, 'Rule for 15 = 3 × 5: ends in 0 or 5, and the digit sum is a multiple of 3.'),
  18: (r) => combined(r, 'Rule for 18 = 2 × 9: even, and the digit sum is a multiple of 9.'),
  36: (r) =>
    combined(
      r,
      'Rule for 36 = 4 × 9: the last two digits a multiple of 4, and the digit sum a multiple of 9.',
    ),
  11: (r) =>
    r
      ? 'From the right, add and subtract the digits in turn (+ − + …): the result leaves the same remainder by 11 as the number.'
      : 'Rule for 11: from the right, add and subtract the digits in turn (+ − + …). The result is 0 or a multiple of 11.',
}

export const multiple: Category = {
  id: 'multiple',
  name: 'MultipleChoice',
  variants: (difficulty) => (difficulty === 'easy' ? ['standard'] : ['standard', 'remainder']),

  paramGroups(difficulty, variant, length) {
    const tricks = difficulty === 'hard' && length <= TRICK_MAX_LENGTH
    const divisors = tricks ? [...RULE_DIVISORS, ...TRICK_DIVISORS] : RULE_DIVISORS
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

  rule(p, variant) {
    const d = divisorOf(p)
    const remainder = variant === 'remainder'
    const m = TRICK_MULTIPLIER[d]
    if (m !== undefined)
      return remainder
        ? `Remainder by ${d}: subtract a multiple you know (${d} × 10 = ${d * 10}, ${d} × 100 = ${d * 100}) until what's left is small.`
        : `Rule for ${d}: ${trickRule(d, m)}. Repeat until the number is small: it's a multiple of ${d} exactly when the original is.`
    return RULE_CARD[d]!(remainder)
  },

  tip: (n, p) => ruleTip(n, divisorOf(p), p.remainder ?? 0),

  prompt(p, variant, length) {
    const d = divisorOf(p)
    return variant === 'remainder'
      ? `Make a ${length}-digit number that leaves ${p.remainder} when divided by ${d}`
      : `Make a ${length}-digit multiple of ${d}`
  },
}
