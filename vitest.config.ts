import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    maxWorkers: 4,
    exclude: ['e2e/**', '**/node_modules/**', '**/dist/**'],
    coverage: {
      provider: 'v8',
      // Pure domain, state, localization, sprite-mapping, and client helper logic.
      include: [
        'packages/engine/src/**/*.ts',
        'packages/data/src/localSprites.ts',
        'packages/i18n/src/translations.ts',
        'apps/web/src/state/**/*.ts',
        'apps/web/src/components/raid/topCounters/counterSearch.ts',
        'apps/web/src/components/tools/ivBarReader.ts',
      ],
      exclude: ['**/*.test.ts', '**/testFixtures.ts', '**/testFakes.ts'],
      reporter: ['text', 'text-summary'],
      thresholds: { statements: 95, lines: 95, functions: 95, branches: 85 },
    },
  },
});
