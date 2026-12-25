import { digitsOf, digitSum, isPrime, isqrt, smallestFactor } from '../numberTheory'
import type { Category } from './types'

export const prime: Category = {
  id: 'prime',
  name: 'PrimeLocation',
  variants: (difficulty) => (difficulty === 'easy' ? ['standard'] : ['standard', 'unfactor']),
  // 3-digit primes only: checking needs primes up to 31; 4 digits needs up to 97, too much by hand (Ram, 2026-12-25)
  maxLength: 3,
  paramGroups: () => [[{}]],
  paramKey: () => '-',
  test: (n) => isPrime(n),
  rule: () =>
    'Primes larger than 5 end in 1, 3, 7 or 9, and their digit sum is not a multiple of 3. Then try dividing by 7, 11, 13, … up to the square root.',

  explain(n) {
    if (isPrime(n)) return { reason: `${n} is prime.` }
    if (n < 2) return { reason: `${n} is not prime.` }
    const f = smallestFactor(n)
    return {
      reason: `${n} is composite. Divisible by ${f} (${f} × ${n / f} = ${n}).`,
      smallestFactor: f,
    }
  },

  tip(n) {
    const last = n % 10
    if (n > 5 && [0, 2, 4, 5, 6, 8].includes(last))
      return `Ending rule: primes larger than 5 only end in 1, 3, 7 or 9. ${n} ends in ${last}.`
    const sum = digitSum(n)
    if (sum % 3 === 0)
      return `Digit-sum rule: ${digitsOf(n).join(' + ')} = ${sum}, a multiple of 3, so ${n} is divisible by 3.`
    if (isPrime(n)) return 'Ending rule: primes larger than 5 only end in 1, 3, 7 or 9.'
    return `After 2, 3 and 5, try 7, 11, 13, … You only need to check up to √${n} ≈ ${isqrt(n)}.`
  },

  prompt: (_params, variant, length) =>
    variant === 'unfactor' ? 'Swap two tiles to make a prime' : `Make a ${length}-digit prime`,
}
