/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig } from 'vite'

// Bundle analysis (`pnpm analyze`): writes bundle-stats.html at the root, outside dist/.
const analyze = process.env.ANALYZE === 'true'

export default defineConfig({
  // GitHub Pages serves the app under /<repo>/: the deploy job sets BASE_PATH; locally it is the root.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss(), analyze && visualizer({ filename: 'bundle-stats.html', gzipSize: true, open: true })],
  build: {
    rolldownOptions: {
      output: {
        // OpenLayers is large and rarely changes: in its own chunk, it stays cached between deploys.
        advancedChunks: { groups: [{ name: 'ol', test: /node_modules[\\/]ol[\\/]/ }] },
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    // The tests read the Portuguese texts (src/test/setup.ts).
    setupFiles: ['src/test/setup.ts'],
    restoreMocks: true,
  },
})
