<template>
  <header class="flex items-center justify-between border-b border-border px-4 py-3">
    <div class="flex items-baseline gap-2">
      <span class="text-lg font-bold tracking-tight">NumberCrunch</span>
      <span class="text-xs uppercase tracking-widest text-muted-foreground">{{ mode }}</span>
    </div>
    <div v-if="total" class="flex items-center gap-4 text-sm tabular-nums">
      <div class="text-right">
        <div class="text-[10px] uppercase tracking-widest text-muted-foreground">Round</div>
        <div class="font-semibold">{{ Math.min(round, total) }} / {{ total }}</div>
      </div>
      <div class="text-right">
        <div class="text-[10px] uppercase tracking-widest text-muted-foreground">Score</div>
        <div class="font-semibold"><NumberFlow :value="score" /> / {{ answered }}</div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import NumberFlow from '@number-flow/vue'

defineProps<{
  mode: string
  /** 1-based */
  round: number
  total: number
  score: number
  answered: number
}>()
</script>
