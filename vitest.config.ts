import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['server/**/*.test.ts', 'ai/**/*.test.ts', 'docs/**/*.test.ts'] },
});
