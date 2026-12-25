import { shareText } from '@/engine/share'

/** Share sheet on phones, clipboard elsewhere. */
export async function shareResult(
  date: string,
  results: boolean[],
): Promise<'shared' | 'copied' | 'error'> {
  const text = shareText(date, results)
  if (navigator.share) {
    try {
      await navigator.share({ text })
      return 'shared'
    } catch {
      // Cancelled or unsupported: fall back to the clipboard
    }
  }
  try {
    await navigator.clipboard.writeText(text)
    return 'copied'
  } catch {
    return 'error'
  }
}
