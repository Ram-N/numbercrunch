<template>
  <div class="flex justify-center gap-2" :class="{ 'nc-shake': shaking === -1 }" role="group" aria-label="Answer slots">
    <button
      v-for="(digit, i) in digits"
      :key="i"
      type="button"
      :disabled="state !== 'playing'"
      :aria-label="digit === null ? `Slot ${i + 1}, empty` : `Slot ${i + 1}, ${digit}`"
      :data-drop="`slot:${i}`"
      class="flex size-14 items-center justify-center rounded-xl border-2 font-mono text-3xl font-bold tabular-nums transition-colors select-none sm:size-16"
      :class="[
        slotClass(digit, i),
        {
          'nc-shake': shaking === i,
          'touch-none cursor-grab': digit !== null && state === 'playing' && locked !== i,
          'opacity-40': lifted === i,
        },
      ]"
      @click="emit('tap', i)"
      @pointerdown="digit !== null && state === 'playing' && locked !== i && emit('press', $event, i)"
    >
      {{ digit ?? '' }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps<{
  digits: (number | null)[]
  selected: number | null
  state: 'playing' | 'correct' | 'wrong'
  /** A tray tile is picked: empty slots invite a tap. */
  targeting: boolean
  /** Slot under a dragged tile. */
  hover: number | null
  /** Slot whose tile is being dragged. */
  lifted: number | null
  /** Slot holding a digit placed for the player. */
  locked: number | null
  /** Refusal to animate: `at` = slot index; no `at` shakes the whole row. */
  shake: { at?: number; id: number } | null
}>()
const emit = defineEmits<{ tap: [slot: number]; press: [e: PointerEvent, slot: number] }>()

const shaking = ref<number | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined
watch(
  () => props.shake?.id,
  () => {
    if (!props.shake) return
    shaking.value = null
    clearTimeout(timer)
    // Next frame, so a repeat of the same refusal restarts the animation
    requestAnimationFrame(() => {
      shaking.value = props.shake?.at ?? -1
      timer = setTimeout(() => (shaking.value = null), 400)
    })
  },
)
onBeforeUnmount(() => clearTimeout(timer))

function slotClass(digit: number | null, i: number): string {
  if (props.state === 'correct') return 'border-correct bg-correct/15 text-correct'
  if (props.state === 'wrong') return 'border-wrong bg-wrong/15 text-wrong'
  if (props.locked === i) return 'border-primary/40 bg-primary/10 text-primary'
  if (props.selected === i || props.hover === i) return 'border-primary bg-primary/15 ring-2 ring-primary/50'
  if (digit === null) return props.targeting ? 'border-dashed border-primary/70' : 'border-dashed border-muted-foreground/40'
  return 'border-border bg-card hover:border-primary/60'
}
</script>
