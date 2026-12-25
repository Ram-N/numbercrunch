<template>
  <div class="text-right">
    <div class="text-[10px] uppercase tracking-widest text-muted-foreground">{{ label }}</div>
    <div class="font-semibold"><slot /></div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string }>()
</script>
