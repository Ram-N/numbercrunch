<template>
  <section class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold">Practice</h1>
      <p class="text-sm text-muted-foreground">Unlimited puzzles. Doesn't count toward your daily streak.</p>
    </div>

    <fieldset class="space-y-2">
      <legend class="mb-2 text-xs uppercase tracking-widest text-muted-foreground">Category</legend>
      <div class="grid grid-cols-2 gap-2">
        <Button
          v-for="c in categories"
          :key="c.label"
          :variant="settings.category === c.id ? 'default' : 'outline'"
          :aria-pressed="settings.category === c.id"
          @click="update({ category: c.id })"
          >{{ c.label }}</Button
        >
      </div>
    </fieldset>

    <fieldset class="space-y-2">
      <legend class="mb-2 text-xs uppercase tracking-widest text-muted-foreground">Mode</legend>
      <div class="grid grid-cols-2 gap-2">
        <Button :variant="!settings.marathon ? 'default' : 'outline'" :aria-pressed="!settings.marathon" @click="update({ marathon: false })"
          >Set of {{ PRACTICE_SET_SIZE }}</Button
        >
        <Button :variant="settings.marathon ? 'default' : 'outline'" :aria-pressed="settings.marathon" @click="update({ marathon: true })"
          >Marathon</Button
        >
      </div>
      <p class="text-sm text-muted-foreground">
        {{ settings.marathon ? 'Keep going until you miss one.' : `${PRACTICE_SET_SIZE} rounds, Easy to Hard, like the daily.` }}
      </p>
    </fieldset>

    <div class="space-y-4 rounded-2xl border border-border p-4">
      <div class="flex items-center justify-between gap-4">
        <Label for="hard" class="flex flex-col items-start gap-0.5">
          <span>Hard Mode</span>
          <span class="text-xs font-normal text-muted-foreground">Medium and Hard only, at most 2 answers</span>
        </Label>
        <Switch id="hard" :model-value="settings.hard" @update:model-value="(v) => update({ hard: v })" />
      </div>
      <div class="flex items-center justify-between gap-4">
        <Label for="timed" class="flex flex-col items-start gap-0.5">
          <span>Timed</span>
          <span class="text-xs font-normal text-muted-foreground">20 seconds a puzzle; time up scores 0</span>
        </Label>
        <Switch id="timed" :model-value="settings.timed" @update:model-value="(v) => update({ timed: v })" />
      </div>
    </div>

    <Button size="lg" class="w-full" @click="emit('start')">Start</Button>

    <dl v-if="stats.rounds" class="grid grid-cols-3 gap-2 text-center">
      <div class="rounded-xl bg-card p-2">
        <dt class="text-xs text-muted-foreground">Rounds</dt>
        <dd class="font-mono font-semibold tabular-nums">{{ stats.rounds }}</dd>
      </div>
      <div class="rounded-xl bg-card p-2">
        <dt class="text-xs text-muted-foreground">Accuracy</dt>
        <dd class="font-mono font-semibold tabular-nums">{{ Math.round((100 * stats.correct) / stats.rounds) }}%</dd>
      </div>
      <div class="rounded-xl bg-card p-2">
        <dt class="text-xs text-muted-foreground">Best marathon</dt>
        <dd class="font-mono font-semibold tabular-nums">
          {{ stats.bestMarathon }}<span v-if="stats.bestMarathonHard" class="text-muted-foreground"> · {{ stats.bestMarathonHard }} hard</span>
        </dd>
      </div>
    </dl>
  </section>
</template>

<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { CATEGORIES } from '@/engine/categories'
import { PRACTICE_SET_SIZE } from '@/engine/generator'
import type { CategoryId } from '@/engine/types'
import type { PracticeSettings, PracticeStats } from '@/services/persistence'

const props = defineProps<{ settings: PracticeSettings; stats: PracticeStats }>()
const emit = defineEmits<{ 'update:settings': [settings: PracticeSettings]; start: [] }>()

const categories: { id: CategoryId | null; label: string }[] = [
  { id: null, label: 'All' },
  ...Object.values(CATEGORIES).map((c) => ({ id: c.id, label: c.name })),
]

function update(change: Partial<PracticeSettings>) {
  emit('update:settings', { ...props.settings, ...change })
}
</script>
