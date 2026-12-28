<template>
  <section class="space-y-5 text-center">
    <div>
      <div class="text-xs uppercase tracking-widest text-muted-foreground">
        {{ marathon ? 'Marathon over' : 'Practice set' }}{{ hard ? ' · Hard Mode' : '' }}
      </div>
      <div v-if="marathon" class="mt-1">
        <div class="font-mono text-6xl font-bold tabular-nums">{{ score }}</div>
        <div class="text-muted-foreground">
          in a row{{ score > bestBefore ? ' · new best!' : ` · best ${bestBefore}` }}
        </div>
      </div>
      <template v-else>
        <div v-if="score === total" class="perfect-crown mt-2 text-5xl leading-none" aria-hidden="true">👑</div>
        <div class="mt-1 font-mono text-6xl font-bold tabular-nums">{{ score }} / {{ total }}</div>
      </template>
    </div>

    <div class="grid grid-cols-3 gap-2">
      <div v-for="b in breakdown.filter((b) => b.total)" :key="b.name" class="rounded-xl border border-border bg-card p-2">
        <div class="text-xs text-muted-foreground">{{ b.name }}</div>
        <div class="font-mono text-lg font-semibold tabular-nums">{{ b.correct }}/{{ b.total }}</div>
      </div>
    </div>

    <div class="text-sm">
      <span class="text-xs uppercase tracking-widest text-muted-foreground">Time</span>
      <span class="ml-2 font-semibold tabular-nums">{{ formatTime(elapsedMs) }}</span>
    </div>

    <div class="flex flex-col gap-2">
      <Button size="lg" @click="emit('again')">Play again</Button>
      <Button size="lg" variant="outline" @click="emit('options')">Change options</Button>
      <Button size="lg" variant="ghost" as-child><RouterLink to="/">Back to the Daily Puzzle</RouterLink></Button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import { formatTime } from '@/utils/formatTime'

defineProps<{
  marathon: boolean
  hard: boolean
  score: number
  total: number
  /** Marathon best before this run. */
  bestBefore: number
  breakdown: { name: string; correct: number; total: number }[]
  elapsedMs: number
}>()
const emit = defineEmits<{ again: []; options: [] }>()
</script>

<style scoped>
/* Perfect score: a crown drops onto the score, as in DatePick and BorderLine */
.perfect-crown {
  animation: crown-drop 0.6s ease-out;
}
@keyframes crown-drop {
  from { transform: translateY(-24px) scale(0.6); opacity: 0; }
  to { transform: none; opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .perfect-crown { animation: none; }
}
</style>
