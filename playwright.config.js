// Playwright end-to-end tests. The app is opened straight from disk (file://), like you do by double-clicking.
// Uses the installed Google Chrome, so no browser download is needed.
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // 2 workers: each is a whole Chrome, and with more the laptop runs out of memory or time. No retries: a flaky test is
  // fixed or deleted. 90 s, not the default 30, because the processor throttles on battery.
  workers: process.env.CI ? undefined : 2,
  timeout: 90000,
  retries: 0,
  reporter: [['list']],
  // Only sync.spec.js uses it; the other specs open index.html from disk.
  webServer: { command: 'node tests/e2e/server.js', url: 'http://localhost:4173/index.html', reuseExistingServer: !process.env.CI },
  use: {
    channel: 'chrome',
    trace: 'retain-on-failure',
    viewport: { width: 1100, height: 900 },
    testIdAttribute: 'data-testid'
  }
});
