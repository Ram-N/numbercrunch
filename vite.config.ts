import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue({
      // <genwise-auth> comes from games-api's auth.js, not a Vue component
      template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith('genwise-') } },
    }),
    tailwindcss(),
  ],
  // Own port: 5173 is shared with other local apps, and a PWA's service worker there hijacks the page
  server: { port: 5180, strictPort: true },
  preview: { port: 4180, strictPort: true },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
