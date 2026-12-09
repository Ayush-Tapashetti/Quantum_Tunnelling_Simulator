import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  use: {
    launchOptions: { executablePath: process.env.PW_CHROMIUM ?? undefined },
    baseURL: 'http://localhost:4173',
    viewport: { width: 1400, height: 850 },
  },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173', reuseExistingServer: true, timeout: 120000 },
});
