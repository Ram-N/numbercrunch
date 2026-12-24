<template>
  <main class="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-6 px-4">
    <h1 class="text-4xl font-bold tracking-tight">NumberCrunch</h1>
    <p class="text-muted-foreground">Eight puzzles. One shot.</p>
    <p class="text-sm text-muted-foreground">Daily puzzle for {{ date }} — coming soon.</p>
    <Button disabled>Start</Button>
  </main>
</template>

<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { todayUtc } from '@/engine/rng'

const date = todayUtc()
</script>
