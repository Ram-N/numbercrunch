<template>
  <section class="space-y-5 text-center">
    <!-- The GenWise Games logo always leads home to the games menu -->
    <a href="https://games.genwise.in" class="mx-auto block w-fit" title="More GenWise Games">
      <img src="/brand/genwise-games-on-dark.svg" alt="GenWise Games" class="h-6" />
    </a>
    <div>
      <div class="text-xs uppercase tracking-widest text-muted-foreground">Daily Puzzle · {{ date }}</div>
      <div v-if="score === total" class="perfect-crown mt-2 text-5xl leading-none" aria-hidden="true">👑</div>
      <div class="mt-1 font-mono text-6xl font-bold tabular-nums">{{ score }} / {{ total }}</div>
      <div class="mt-2 text-2xl tracking-wider" aria-hidden="true">{{ grid }}</div>
    </div>

    <div class="grid grid-cols-3 gap-2">
      <div v-for="b in breakdown" :key="b.name" class="rounded-xl border border-border bg-card p-2">
        <div class="text-xs text-muted-foreground">{{ b.name }}</div>
        <div class="font-mono text-lg font-semibold tabular-nums">{{ b.correct }}/{{ b.total }}</div>
      </div>
    </div>

    <div class="flex justify-center gap-8 text-sm">
      <div>
        <div class="text-xs uppercase tracking-widest text-muted-foreground">Time</div>
        <div class="font-semibold tabular-nums">{{ time }}</div>
      </div>
      <div>
        <div class="text-xs uppercase tracking-widest text-muted-foreground">Streak</div>
        <div class="font-semibold tabular-nums">{{ streak }} {{ streak === 1 ? 'day' : 'days' }}</div>
      </div>
    </div>

    <div class="space-y-2">
      <div class="text-xs uppercase tracking-widest text-muted-foreground">Your week</div>
      <WeekStrip :days="week" :today="date" />
    </div>

    <div class="flex flex-col gap-2">
      <!-- Standard GenWise Share + Copy (games-api share.js) -->
      <genwise-share :options.prop="shareOptions" />
      <Button size="lg" variant="outline" as-child><RouterLink to="/practice">Practice Mode</RouterLink></Button>
    </div>

    <ol class="space-y-1 text-left text-sm">
      <li v-for="(r, i) in rounds" :key="i" class="flex items-center justify-between rounded-lg bg-card px-3 py-1.5">
        <span class="text-muted-foreground">{{ i + 1 }}. {{ r.name }}</span>
        <span class="font-mono tabular-nums" :class="r.correct ? 'text-correct' : 'text-wrong'">
          {{ r.answer }} {{ r.correct ? '✓' : '✗' }}
        </span>
      </li>
    </ol>
    <p class="text-sm text-muted-foreground">A new set arrives at midnight UTC.</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import type { ShareOptions } from '@/engine/share'
import WeekStrip from '@/components/WeekStrip.vue'
import type { DayTile } from '@/services/history'
import { formatTime } from '@/utils/formatTime'

const props = defineProps<{
  date: string
  score: number
  total: number
  breakdown: { name: string; correct: number; total: number }[]
  rounds: { name: string; answer: string; correct: boolean }[]
  elapsedMs: number
  streak: number
  /** The last 7 days, oldest first */
  week: DayTile[]
  shareOptions: ShareOptions
}>()

const grid = computed(() => props.rounds.map((r) => (r.correct ? '🟩' : '🟥')).join(''))
const time = computed(() => formatTime(props.elapsedMs))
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
