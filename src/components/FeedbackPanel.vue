<template>
  <section class="space-y-4 rounded-2xl border border-border bg-card p-4" aria-live="polite">
    <div class="flex items-center justify-between">
      <span class="text-lg font-bold" :class="correct ? 'text-correct' : 'text-wrong'">
        {{ correct ? 'Correct' : result ? 'Not this time' : "Time's up" }}
      </span>
      <span class="font-mono text-lg font-bold" :class="correct ? 'text-correct' : 'text-muted-foreground'">
        {{ correct ? '+1' : '0' }}
      </span>
    </div>

    <p>{{ result ? result.reason : 'No answer in 20 seconds.' }}</p>

    <div>
      <div class="text-xs uppercase tracking-widest text-muted-foreground">
        Valid {{ puzzle.validSolutions.length === 1 ? 'answer' : 'answers' }}
      </div>
      <div class="mt-1 flex flex-wrap gap-2 font-mono text-lg tabular-nums">
        <span
          v-for="n in puzzle.validSolutions"
          :key="n"
          class="rounded-md px-1.5"
          :class="n === result?.submittedNumber ? 'bg-correct/20 text-correct' : 'bg-secondary'"
          >{{ n }}</span
        >
      </div>
    </div>

    <div class="rounded-xl bg-primary/10 p-3 text-sm">
      <div class="mb-1 text-xs font-semibold uppercase tracking-widest text-primary">Easy Spot</div>
      {{ result ? result.tip : ruleText }}
    </div>

    <Button class="w-full" size="lg" @click="emit('next')">{{ nextLabel }}</Button>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Button } from '@/components/ui/button'
import type { Puzzle, ValidationResult } from '@/engine/types'

const props = defineProps<{
  puzzle: Puzzle
  /** Null when time ran out. */
  result: ValidationResult | null
  /** Shown as the tip after a time-out (there's no answer to work an example on). */
  ruleText: string
  nextLabel: string
}>()
const emit = defineEmits<{ next: [] }>()

const correct = computed(() => props.result?.isValid ?? false)
</script>
