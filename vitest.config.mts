import { defineConfig } from 'vitest/config'
import path from 'node:path'

// Unit tests for the pure logic (lib/**) — form validation, list reordering,
// and the CV heuristic scorer — and for the editor's hooks (hooks/**, *.test.tsx, run in jsdom with
// Testing Library's renderHook). Deliberately doesn't render the templates: they're visual, and the
// e2e suite covers what they draw.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
  test: {
    environment: 'node',
    include: ['**/*.test.{ts,tsx}'],
    exclude: ['node_modules/**', '.next/**'],
  },
})
