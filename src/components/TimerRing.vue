<template>
  <div class="relative size-10" role="timer" :aria-label="`${seconds} seconds left`">
    <svg viewBox="0 0 36 36" class="size-10 -rotate-90">
      <circle cx="18" cy="18" r="15" fill="none" stroke="var(--border)" stroke-width="3" />
      <circle
        cx="18"
        cy="18"
        r="15"
        fill="none"
        :stroke="urgent ? 'var(--wrong)' : 'var(--primary)'"
        stroke-width="3"
        stroke-linecap="round"
        :stroke-dasharray="CIRCUMFERENCE"
        :stroke-dashoffset="CIRCUMFERENCE * (1 - timeLeftMs / totalMs)"
        class="transition-[stroke-dashoffset] duration-100 ease-linear"
      />
    </svg>
    <span
      class="absolute inset-0 flex items-center justify-center text-xs font-bold tabular-nums"
      :class="urgent ? 'text-wrong' : ''"
      >{{ seconds }}</span
    >
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ timeLeftMs: number; totalMs: number }>()
const CIRCUMFERENCE = 2 * Math.PI * 15
const seconds = computed(() => Math.ceil(props.timeLeftMs / 1000))
const urgent = computed(() => props.timeLeftMs <= 5000)
</script>
