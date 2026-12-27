import { fallbackText, shareOptions, type ShareOptions } from '@/engine/share'

export type ShareOutcome = 'shared' | 'cancelled' | 'copied' | 'error'

declare global {
  interface Window {
    /** games-api's share.js: the standard GenWise share message */
    genwiseShare?: { share(o: ShareOptions): Promise<ShareOutcome> }
  }
}

/** Share sheet on phones, clipboard elsewhere. */
export async function shareResult(date: string, results: boolean[], streak = 0): Promise<ShareOutcome> {
  const o = shareOptions(date, results, streak)
  if (window.genwiseShare) return window.genwiseShare.share(o)
  try {
    await navigator.clipboard.writeText(fallbackText(o))
    return 'copied'
  } catch {
    return 'error'
  }
}
