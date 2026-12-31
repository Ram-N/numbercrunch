// The player's recent dailies for the end screen's last 7 days, as ClueChain shows them:
// this device's record, overlaid by the account's history from games-api when signed in.
import { ref } from 'vue'
import { GAME_ID } from './gamesApi'
import { previousDay, type DayResult } from './persistence'

/** The account's finished dailies ('YYYY-MM-DD' → score); empty for guests or until it arrives. */
export const accountHistory = ref<Record<string, DayResult>>({})

/** games-api's address: wherever auth.js came from, so a local `wrangler dev` copy works too. */
function apiBase(): string {
  const src = document.querySelector<HTMLScriptElement>('script[src$="/auth.js"]')?.src
  return src ? new URL(src).origin : 'https://games-api.genwise.in'
}

async function fetchHistory() {
  const user = await window.genwiseAuth?.ready?.catch(() => null)
  if (!user) return
  try {
    const res = await fetch(`${apiBase()}/${GAME_ID}/history?limit=30`, { credentials: 'include' })
    if (!res.ok) return
    const rows = (await res.json()) as { puzzle_date: string; score: number; max_score: number | null }[]
    accountHistory.value = Object.fromEntries(
      rows.map((r) => [r.puzzle_date, { score: r.score, total: r.max_score ?? r.score }]),
    )
  } catch {
    // Offline or games-api down: the device's own record still shows
  }
}

let listening = false

/** Fetches now, and again whenever a save lands (auth.js fires genwise-auth:stats). */
export function prefetchHistory() {
  void fetchHistory()
  if (listening) return
  listening = true
  window.addEventListener('genwise-auth:stats', (e) => {
    if ((e as CustomEvent).detail === GAME_ID) void fetchHistory()
  })
}

export interface DayTile {
  date: string
  result: DayResult | null
}

/** The n days ending `today` (UTC dates, like the dailies), oldest first. */
export function lastDays(history: Record<string, DayResult>, today: string, n = 7): DayTile[] {
  const days: DayTile[] = []
  let date = today
  for (let i = 0; i < n; i++) {
    days.unshift({ date, result: history[date] ?? null })
    date = previousDay(date)
  }
  return days
}
