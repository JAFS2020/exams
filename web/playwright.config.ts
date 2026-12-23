import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  retries: 0,
  // The AI and the database use a full processor each.
  workers: 2,
  use: { baseURL: 'http://127.0.0.1:4710/exams/' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    {
      name: 'phone',
      use: { ...devices['Pixel 7'], channel: 'chrome', viewport: { width: 360, height: 780 } },
    },
  ],
  webServer: {
    command: 'npx sirv dist --port 4710 --host 127.0.0.1 --quiet',
    url: 'http://127.0.0.1:4710/exams/',
  },
});
