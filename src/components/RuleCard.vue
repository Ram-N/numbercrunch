<template>
  <div class="rounded-xl border border-border">
    <button
      type="button"
      class="flex w-full items-center justify-between px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
      :aria-expanded="open"
      @click="emit('toggle')"
    >
      <span class="font-medium">Rule Card</span>
      <span aria-hidden="true">{{ open ? '−' : '+' }}</span>
    </button>
    <p v-if="open" class="border-t border-border px-3 py-2 text-sm">{{ text }}</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{ text: string; open: boolean }>()
const emit = defineEmits<{ toggle: [] }>()
</script>
