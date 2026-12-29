<template>
  <section class="space-y-2 text-center">
    <div class="flex flex-wrap items-center justify-center gap-1.5">
      <Badge>{{ category.name }}</Badge>
      <Badge v-if="variantLabel" variant="secondary">{{ variantLabel }}</Badge>
      <Badge variant="outline">{{ puzzle.length }} digits</Badge>
      <Badge variant="outline" class="capitalize">{{ puzzle.difficulty }}</Badge>
    </div>
    <h2 class="text-xl font-semibold text-balance">{{ category.prompt(puzzle.params, puzzle.variant, puzzle.length, givenOf(puzzle)) }}</h2>
    <p class="text-sm text-muted-foreground">
      {{ count }} valid {{ count === 1 ? 'answer' : 'answers' }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Badge } from '@/components/ui/badge'
import { CATEGORIES } from '@/engine/categories'
import { givenOf, VARIANT_LABEL, type Puzzle } from '@/engine/types'

const props = defineProps<{ puzzle: Puzzle }>()
const category = computed(() => CATEGORIES[props.puzzle.category])
const variantLabel = computed(() => VARIANT_LABEL[props.puzzle.variant])
const count = computed(() => props.puzzle.validSolutions.length)
</script>
