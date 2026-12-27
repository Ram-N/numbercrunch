import { ref } from 'vue'

// The standard GenWise share message and its Share + Copy buttons (<genwise-share>) come from
// games-api's share.js; this only supplies a signed-in player's streak from their account.

/** The account's current streak; null for guests or until it arrives (then the device's is used). */
export const accountStreak = ref<number | null>(null)

export function prefetchStreak() {
  window.genwiseAuth?.streak?.('numbercrunch')
    .then((n) => { accountStreak.value = n })
    .catch(() => {})
}
