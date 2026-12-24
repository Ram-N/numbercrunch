/** Spoiler-free share line, e.g. "NumberCrunch 2026-12-23 · 6/8 🟩🟩🟩🟥🟩🟩🟥🟩". */
export function shareText(date: string, results: boolean[]): string {
  const score = results.filter(Boolean).length
  return `NumberCrunch ${date} · ${score}/${results.length} ${results.map((r) => (r ? '🟩' : '🟥')).join('')}`
}
