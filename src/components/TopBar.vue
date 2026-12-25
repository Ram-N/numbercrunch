<template>
  <header class="border-b border-border px-4 pt-2 pb-3">
    <div class="flex items-center justify-between gap-2">
      <span class="text-lg leading-tight font-bold tracking-tight">NumberCrunch</span>
      <!-- Shared sign-in from games-api's auth.js: Sign in, or streak chip + avatar + Sign out -->
      <genwise-auth
        class="auth"
        game="NumberCrunch"
        stats="numbercrunch"
        welcome
        welcome-text="Sign in to keep your streak and progress across devices, or play as a guest."
      />
    </div>
    <div class="flex items-end justify-between gap-2">
      <nav class="flex gap-3 text-xs uppercase tracking-widest" aria-label="Modes">
        <RouterLink to="/" class="nav-link">Daily</RouterLink>
        <RouterLink to="/practice" class="nav-link">Practice</RouterLink>
      </nav>
      <div class="flex items-center gap-4 text-sm tabular-nums">
        <slot />
      </div>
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

.auth {
  color: var(--muted-foreground);
  font-size: 0.8rem;
}
.auth::part(signin) {
  padding: 4px 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
}
/* The avatar and streak chip are enough on a phone */
@media (max-width: 400px) {
  .auth::part(name) {
    display: none;
  }
}
</style>
