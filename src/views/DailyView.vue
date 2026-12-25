<template>
  <div class="mx-auto flex min-h-dvh max-w-md flex-col">
    <TopBar>
      <template v-if="store.puzzles.length">
        <StatBox label="Round">{{ Math.min(store.current + 1, store.puzzles.length) }} / {{ store.puzzles.length }}</StatBox>
        <StatBox label="Score"><NumberFlow :value="store.score" /> / {{ store.answered }}</StatBox>
      </template>
    </TopBar>

    <main class="flex flex-1 flex-col gap-6 px-4 py-6">
      <p v-if="store.phase === 'loading'" class="m-auto text-muted-foreground">Crunching today's numbers…</p>

      <SummaryCard
        v-else-if="store.phase === 'complete'"
        :date="store.date"
        :score="store.score"
        :total="store.puzzles.length"
        :breakdown="store.breakdown"
        :rounds="summaryRounds"
        :elapsed-ms="store.elapsedMs"
        :streak="store.streak"
        @share="share"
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
import { computed, onMounted } from 'vue'
import { toast } from 'vue-sonner'
import RoundPlay from '@/components/RoundPlay.vue'
import StatBox from '@/components/StatBox.vue'
import SummaryCard from '@/components/SummaryCard.vue'
import TopBar from '@/components/TopBar.vue'
import { CATEGORIES } from '@/engine/categories'
import { shareResult } from '@/services/sharing'
import { useDailyStore } from '@/stores/daily'

const store = useDailyStore()

const summaryRounds = computed(() =>
  store.puzzles.map((p, i) => {
    const r = store.results[i]
    return { name: CATEGORIES[p.category].name, answer: r ? r.digits.join('') : '—', correct: !!r?.correct }
  }),
)

async function share() {
  const outcome = await shareResult(store.date, store.results.map((r) => !!r?.correct))
  if (outcome === 'copied') toast.success('Result copied')
  else if (outcome === 'error') toast.error('Could not copy the result')
}

onMounted(() => void store.init())
</script>
