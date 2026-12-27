/** Fields for the standard GenWise share message (games-api's share.js lays them out). Spoiler-free. */
export interface ShareOptions {
  game: 'numbercrunch'
  date: string
  score: string
  grid: string
  perfect: boolean
  lines: string[]
}

export function shareOptions(date: string, results: boolean[], streak = 0): ShareOptions {
  const score = results.filter(Boolean).length
  return {
    game: 'numbercrunch',
    date,
    score: `${score}/${results.length}`,
    grid: results.map((r) => (r ? '🟩' : '🟥')).join(''),
    perfect: score === results.length,
    lines: streak > 1 ? [`🔥 ${streak}-day streak`] : [],
  }
}

/** Plain fallback when share.js hasn't loaded. */
export function fallbackText(o: ShareOptions): string {
  return [`NumberCrunch ${o.date} · ${o.score} ${o.grid}`, ...o.lines, 'https://numbercrunch.genwise.in/'].join('\n')
}
