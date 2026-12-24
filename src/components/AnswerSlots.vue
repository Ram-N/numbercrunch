<template>
  <div class="flex justify-center gap-2" :class="{ 'nc-shake': shaking === -1 }" role="group" aria-label="Answer slots">
    <button
      v-for="(digit, i) in digits"
      :key="i"
      type="button"
      :disabled="state !== 'playing'"
      :aria-label="digit === null ? `Slot ${i + 1}, empty` : `Slot ${i + 1}, ${digit}`"
      class="flex size-14 items-center justify-center rounded-xl border-2 font-mono text-3xl font-bold tabular-nums transition-colors sm:size-16"
      :class="[slotClass(digit, i), { 'nc-shake': shaking === i }]"
      @click="emit('tap', i)"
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
  /** Refusal to animate: `at` = slot index; no `at` shakes the whole row. */
  shake: { at?: number; id: number } | null
}>()
const emit = defineEmits<{ tap: [slot: number] }>()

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
  if (props.selected === i) return 'border-primary bg-primary/15 ring-2 ring-primary/50'
  return digit === null ? 'border-dashed border-muted-foreground/40' : 'border-border bg-card hover:border-primary/60'
}
</script>
