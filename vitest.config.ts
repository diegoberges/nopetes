import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'api/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/lib/**/*.ts', 'src/state/**/*.ts', 'src/i18n/**/*.ts', 'api/**/*.ts'],
      reporter: ['text', 'lcov'],
    },
  },
})
