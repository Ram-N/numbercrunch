<template>
  <header class="flex items-center justify-between border-b border-border px-4 py-3">
    <div class="flex flex-col">
      <span class="text-lg leading-tight font-bold tracking-tight">NumberCrunch</span>
      <nav class="flex gap-3 text-xs uppercase tracking-widest" aria-label="Modes">
        <RouterLink to="/" class="nav-link">Daily</RouterLink>
        <RouterLink to="/practice" class="nav-link">Practice</RouterLink>
      </nav>
    </div>
    <div class="flex items-center gap-4 text-sm tabular-nums">
      <slot />
    </div>
  </header>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<style scoped>
.nav-link {
  color: var(--muted-foreground);
}
.nav-link:hover {
  color: var(--foreground);
}
.nav-link.router-link-exact-active {
  color: var(--primary);
  font-weight: 600;
}
</style>
