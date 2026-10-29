import { defineConfig } from 'vitest/config'
import path from 'node:path'

// Unit tests for the pure logic (lib/**) — form validation, list reordering,
// and the CV heuristic scorer. Deliberately doesn't touch React rendering:
// the 24 templates are visual and better covered by manual/visual review than
// brittle DOM snapshots.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
  test: {
    environment: 'node',
    include: ['**/*.test.ts'],
    exclude: ['node_modules/**', '.next/**'],
  },
})
