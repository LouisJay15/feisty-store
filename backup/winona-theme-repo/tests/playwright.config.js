// Playwright end-to-end tests for the Winona Thompson + Feisty theme.
// Against a Shopify preview:  BASE_URL="https://winonathompson.com" PREVIEW_THEME_ID=123 npx playwright test -c tests
// Against the local preview:  PREVIEW=1 BASE_URL=http://127.0.0.1:8765 npx playwright test -c tests
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 45000,
  reporter: [['list']],
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:8765',
    ignoreHTTPSErrors: true,
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
