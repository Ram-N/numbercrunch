// Integer-only helpers. Puzzle numbers have at most 5 digits, so a sieve below 100,000 covers them.

const LIMIT = 100_000
let spf: Uint16Array | null = null // smallest prime factor of composites; 0 for primes, 0 and 1

function sieve(): Uint16Array {
  if (spf) return spf
  spf = new Uint16Array(LIMIT)
  for (let i = 2; i * i < LIMIT; i++) {
    if (spf[i] !== 0) continue
    for (let j = i * i; j < LIMIT; j += i) if (spf[j] === 0) spf[j] = i
  }
  return spf
}

/** Smallest prime factor of n ≥ 2 (n itself when n is prime). */
export function smallestFactor(n: number): number {
  if (n < LIMIT) return sieve()[n] || n
  if (n % 2 === 0) return 2
  for (let i = 3; i * i <= n; i += 2) if (n % i === 0) return i
  return n
}

export function isPrime(n: number): boolean {
  return n >= 2 && smallestFactor(n) === n
}

export function isqrt(n: number): number {
  let r = Math.floor(Math.sqrt(n))
  while (r * r > n) r--
  while ((r + 1) * (r + 1) <= n) r++
  return r
}

export function isSquare(n: number): boolean {
  const r = isqrt(n)
  return r * r === n
}

export function digitsOf(n: number): number[] {
  return String(n).split('').map(Number)
}

export function toNumber(digits: number[]): number {
  return digits.reduce((acc, d) => acc * 10 + d, 0)
}

export function digitSum(n: number): number {
  return digitsOf(n).reduce((a, b) => a + b, 0)
}

/** Repeated digit sum, 1–9 for n ≥ 1. */
export function digitalRoot(n: number): number {
  return n === 0 ? 0 : 1 + ((n - 1) % 9)
}

/** Non-negative remainder (JS % keeps the sign of the dividend). */
export function mod(a: number, m: number): number {
  return ((a % m) + m) % m
}
