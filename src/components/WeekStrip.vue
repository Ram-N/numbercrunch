<template>
  <div class="grid grid-cols-7 gap-1.5" role="list" aria-label="Your last 7 days">
    <div
      v-for="d in days"
      :key="d.date"
      role="listitem"
      class="flex aspect-square flex-col items-center justify-center rounded-lg text-xs"
      :class="[tileClass(d), { 'outline-2 outline-offset-2 outline-primary': d.date === today }]"
      :title="`${label(d.date, { month: 'short', day: 'numeric' })}: ${d.result ? `${d.result.score}/${d.result.total}` : 'not played'}`"
    >
      <span class="min-h-[1em] font-bold tabular-nums">{{ d.result ? `${d.result.score}/${d.result.total}` : '' }}</span>
      <span class="text-[10px] opacity-80">{{ label(d.date, { weekday: 'narrow' }) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DayTile } from '@/services/history'

defineProps<{ days: DayTile[]; today: string }>()

/** Dailies are dated in UTC, so read the date in UTC too (else it can shift a day). */
const label = (date: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' })

// Same tiers as ClueChain's week: perfect (gold ring), 80%+, 50%+, below
function tileClass(d: DayTile): string {
  if (!d.result) return 'bg-muted text-muted-foreground'
  const f = d.result.total ? d.result.score / d.result.total : 0
  if (f >= 1) return 'bg-correct text-background perfect-day'
  if (f >= 0.8) return 'bg-correct/70 text-background'
  if (f >= 0.5) return 'bg-primary/80 text-primary-foreground'
  return 'bg-wrong/80 text-background'
}
</script>

<style scoped>
/* The calendar's golden halo (auth.js) for a perfect day */
.perfect-day {
  box-shadow:
    0 0 0 3px #f5b400,
    0 0 4px 3px rgb(245 180 0 / 0.8);
}
</style>
