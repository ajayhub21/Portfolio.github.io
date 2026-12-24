import { defineConfig, devices } from '@playwright/test'

/**
 * Browser tests against the production build (vite preview). They use the Edge already installed on
 * Windows (channel: 'msedge'), so no Playwright browser download is needed. Run: npm run test:e2e
 */
const BASE = 'http://localhost:4180/Portfolio.github.io/'

export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  // The WebGL ocean is heavy; a few browsers at a time keeps runs reliable.
  workers: 2,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: BASE,
    channel: 'msedge',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Edge'], channel: 'msedge' } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'msedge' } },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4180 --strictPort --bypass-lock',
    url: BASE,
    reuseExistingServer: true,
    timeout: 180_000,
  },
})
