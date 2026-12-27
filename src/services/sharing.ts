import { fallbackText, shareOptions, type ShareOptions } from '@/engine/share'

export type ShareOutcome = 'shared' | 'cancelled' | 'copied' | 'error'

declare global {
  interface Window {
    /** games-api's share.js: the standard GenWise share message */
    genwiseShare?: { share(o: ShareOptions): Promise<ShareOutcome> }
  }
}

// A signed-in player's streak comes from their account, fetched before the Share tap:
// awaiting a fetch inside the tap would cost its user activation on iPhones.
let accountStreak: number | null = null

export function prefetchStreak() {
  window.genwiseAuth?.streak?.('numbercrunch')
    .then((n) => { accountStreak = n })
    .catch(() => {})
}

/** Share sheet on phones, clipboard elsewhere. `localStreak` is this device's, used for guests. */
export async function shareResult(date: string, results: boolean[], localStreak = 0): Promise<ShareOutcome> {
  const o = shareOptions(date, results, accountStreak ?? localStreak)
  if (window.genwiseShare) return window.genwiseShare.share(o)
  try {
    await navigator.clipboard.writeText(fallbackText(o))
    return 'copied'
  } catch {
    return 'error'
  }
}
