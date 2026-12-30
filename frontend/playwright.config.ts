import { defineConfig, devices } from '@playwright/test'

// End-to-end tests drive a real browser against the real Flask backend.
// Start the backend first (cd backend && python app.py), then: npm run test:e2e
// Vite is started automatically. The tests create their own report and delete it at the end.
// Set E2E_PORT if something else already uses 5173.
const URL = `http://127.0.0.1:${process.env.E2E_PORT ?? '5173'}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --strictPort --port ${process.env.E2E_PORT ?? '5173'}`,
    url: URL,
    reuseExistingServer: true,
  },
})
