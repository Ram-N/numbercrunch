<template>
  <div class="mx-auto flex min-h-dvh max-w-md flex-col">
    <TopBar>
      <template v-if="store.puzzles.length && !splash">
        <StatBox label="Round">{{ Math.min(store.current + 1, store.puzzles.length) }} / {{ store.puzzles.length }}</StatBox>
        <StatBox label="Score"><NumberFlow :value="store.score" /> / {{ store.answered }}</StatBox>
      </template>
    </TopBar>

    <main class="flex flex-1 flex-col gap-6 px-4 py-6">
      <p v-if="store.phase === 'loading'" class="m-auto text-muted-foreground">Crunching today's numbers…</p>

      <!-- Splash before a fresh daily set, so every GenWise game opens the same way -->
      <section v-else-if="splash" class="m-auto w-full space-y-6 text-center">
        <div>
          <!-- Every GenWise splash starts with the brand -->
          <a href="https://games.genwise.in" class="mx-auto mb-8 block w-fit" title="More GenWise Games">
            <img src="/brand/genwise-games-on-dark.svg" alt="GenWise Games" class="h-7" />
          </a>
          <p class="mb-2 text-xs tracking-widest text-muted-foreground uppercase">Daily Challenge</p>
          <h1 class="text-4xl font-black tracking-tight">NumberCrunch</h1>
          <p class="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Five puzzles. One shot each. Arrange the digits into primes, multiples and perfect squares.
          </p>
        </div>
        <DailyPuzzleButton @click="begin" />
        <RouterLink to="/practice" class="block text-sm text-muted-foreground hover:text-foreground">
          Or practice
        </RouterLink>
      </section>

      <SummaryCard
        v-else-if="store.phase === 'complete'"
        :date="store.date"
        :score="store.score"
        :total="store.puzzles.length"
        :breakdown="store.breakdown"
        :rounds="summaryRounds"
        :elapsed-ms="store.elapsedMs"
        :streak="streak"
        :week="week"
        :share-options="shareOpts"
      />

      <RoundPlay
        v-else
        :game="store"
        :next-label="store.current === store.puzzles.length - 1 ? 'See your results' : 'Next puzzle'"
      />
    </main>
  </div>
</template>

<script setup lang="ts">
import NumberFlow from '@number-flow/vue'
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import DailyPuzzleButton from '@/components/DailyPuzzleButton.vue'
import RoundPlay from '@/components/RoundPlay.vue'
import StatBox from '@/components/StatBox.vue'
import SummaryCard from '@/components/SummaryCard.vue'
import TopBar from '@/components/TopBar.vue'
import { CATEGORIES } from '@/engine/categories'
import { shareOptions } from '@/engine/share'
import { accountHistory, lastDays, prefetchHistory } from '@/services/history'
import { loadHistory } from '@/services/persistence'
import { accountStreak, prefetchStreak } from '@/services/sharing'
import { useDailyStore } from '@/stores/daily'

const store = useDailyStore()

// Shown only before the first answer; a game in progress or finished skips it
const started = ref(false)
const splash = computed(() => !started.value && store.phase === 'playing' && store.answered === 0)

function begin() {
  started.value = true
  store.start() // the round's clock starts now, not while the splash was up
}

const summaryRounds = computed(() =>
  store.puzzles.map((p, i) => {
    const r = store.results[i]
    return { name: CATEGORIES[p.category].name, answer: r ? r.digits.join('') : '—', correct: !!r?.correct }
  }),
)

/** Last 7 days: this device's record, the account's on top, and today's game as played. */
const week = computed(() =>
  lastDays(
    { ...loadHistory(), ...accountHistory.value, [store.date]: { score: store.score, total: store.puzzles.length } },
    store.date,
  ),
)

/** Signed in: the account's streak (all devices); a guest: this device's. */
const streak = computed(() => accountStreak.value ?? store.streak)

const shareOpts = computed(() => shareOptions(store.date, store.results.map((r) => !!r?.correct), streak.value))

onMounted(() => {
  void store.init()
  prefetchStreak() // the account streak, ready before the Share tap
  prefetchHistory()
})
</script>
