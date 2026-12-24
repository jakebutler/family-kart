import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    maxWorkers: 2,
    minWorkers: 1,
    // Some tests race for minutes of game time, and share the machine.
    testTimeout: 30_000,
    hookTimeout: 60_000,
    include: ['tests/**/*.test.ts', 'packages/**/*.test.ts'],
  },
})
