import { ref } from 'vue'

// The standard GenWise share message and its Share + Copy buttons (<genwise-share>) come from
// games-api's share.js; this only supplies a signed-in player's streak from their account.

/** The account's current streak; null for guests or until it arrives (then the device's is used). */
export const accountStreak = ref<number | null>(null)

function fetchStreak() {
  window.genwiseAuth
    ?.streak?.('numbercrunch')
    .then((n) => {
      accountStreak.value = n
    })
    .catch(() => {})
}

let listening = false

/** Fetches the account streak now, and again whenever a save lands (auth.js fires genwise-auth:stats). */
export function prefetchStreak() {
  fetchStreak()
  if (listening) return
  listening = true
  // Fetched on page load, the streak is yesterday's until today's game is saved
  window.addEventListener('genwise-auth:stats', (e) => {
    if ((e as CustomEvent).detail === 'numbercrunch') fetchStreak()
  })
}
