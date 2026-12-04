import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against the production build: Express serves the API and the built SPA
 * on one origin, on a throwaway in-memory Postgres (PGlite). Run `npm run build` first.
 */
const PORT = 4173;

export default defineConfig({
  testDir: './e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: false, // one database, and the capacity test depends on order
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 } } },
  ],
  webServer: {
    command: 'npm run start -w @veyra/api',
    cwd: '../..',
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: { NODE_ENV: 'production', PORT: String(PORT), PGLITE_DIR: 'memory://', LOG_LEVEL: 'warn' },
  },
});
