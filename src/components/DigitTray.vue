<template>
  <div
    data-drop="tray"
    class="flex flex-wrap justify-center gap-2 rounded-2xl p-2 transition-colors"
    :class="{ 'bg-primary/10 ring-2 ring-primary/40': hover }"
    role="group"
    aria-label="Digit tiles"
  >
    <button
      v-for="(digit, i) in tiles"
      :key="i"
      type="button"
      :disabled="used.has(i)"
      :aria-label="`Tile ${digit}`"
      :aria-pressed="selected === i"
      class="flex size-14 touch-none items-center justify-center rounded-xl border-2 bg-secondary font-mono text-3xl font-bold tabular-nums transition select-none hover:border-primary/60 active:scale-95 disabled:opacity-25 sm:size-16"
      :class="[selected === i ? 'border-primary bg-primary/20 ring-2 ring-primary/50' : 'border-border', lifted === i ? 'opacity-40' : 'cursor-grab']"
      @click="emit('tap', i)"
      @pointerdown="!used.has(i) && emit('press', $event, i)"
    >
      {{ digit }}
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  tiles: number[]
  used: Set<number>
  /** Tile picked, waiting for a slot tap. */
  selected: number | null
  /** A placed tile is dragged over the tray (dropping sends it back). */
  hover: boolean
  /** Tile being dragged. */
  lifted: number | null
}>()
const emit = defineEmits<{ tap: [tile: number]; press: [e: PointerEvent, tile: number] }>()
</script>
