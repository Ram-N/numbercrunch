<template>
  <div class="flex flex-wrap justify-center gap-2" role="group" aria-label="Digit tiles">
    <button
      v-for="(digit, i) in tiles"
      :key="i"
      type="button"
      :disabled="used.has(i)"
      :aria-label="`Tile ${digit}`"
      class="flex size-14 items-center justify-center rounded-xl border-2 border-border bg-secondary font-mono text-3xl font-bold tabular-nums transition hover:border-primary/60 active:scale-95 disabled:opacity-25 sm:size-16"
      @click="emit('tap', i)"
    >
      {{ digit }}
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{ tiles: number[]; used: Set<number> }>()
const emit = defineEmits<{ tap: [tile: number] }>()
</script>
