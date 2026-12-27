/** Fields for the standard GenWise share message (games-api's share.js lays them out). Spoiler-free. */
export interface ShareOptions {
  game: 'numbercrunch'
  date: string
  score: string
  grid: string
  perfect: boolean
  /** share.js shows it from 2 days up */
  streak: number
}

export function shareOptions(date: string, results: boolean[], streak = 0): ShareOptions {
  const score = results.filter(Boolean).length
  return {
    game: 'numbercrunch',
    date,
    score: `${score}/${results.length}`,
    grid: results.map((r) => (r ? '🟩' : '🟥')).join(''),
    perfect: score === results.length,
    streak,
  }
}

/** Plain fallback when share.js hasn't loaded. */
export function fallbackText(o: ShareOptions): string {
  const streak = o.streak >= 2 ? [`🔥 ${o.streak}-day streak`] : []
  return [`NumberCrunch ${o.date} · ${o.score} ${o.grid}`, ...streak, 'https://numbercrunch.genwise.in/'].join('\n')
}
