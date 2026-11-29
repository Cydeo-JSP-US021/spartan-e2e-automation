import { defineConfig, devices } from '@playwright/test';
import { envConfig } from './utilities/envConfig';

const crossBrowserEnabled = process.env.CROSS_BROWSER === 'true';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : envConfig.workers,
  timeout: envConfig.defaultTimeoutMs,

  expect: {
    timeout: envConfig.expectTimeoutMs,
  },

  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['junit', { outputFile: 'test-results/junit-results.xml' }],
  ],

  use: {
    baseURL: envConfig.baseUrl,
    headless: envConfig.headless,
    actionTimeout: envConfig.actionTimeoutMs,
    navigationTimeout: envConfig.navigationTimeoutMs,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    extraHTTPHeaders: envConfig.getAuthHeaders(),
  },

  projects: [
    {
      name: 'warmup',
      testMatch: /global\.setup\.ts/,
      timeout: envConfig.warmupTimeoutMs,
    },
    {
      name: 'seed',
      testMatch: /seed\.spec\.ts/,
      dependencies: ['warmup'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'api',
      testDir: './tests/api',
      dependencies: ['warmup'],
    },
    {
      name: 'ui-chromium',
      testDir: './tests/ui',
      dependencies: ['warmup'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'e2e-chromium',
      testDir: './tests/e2e',
      dependencies: ['warmup'],
      use: { ...devices['Desktop Chrome'] },
    },
    ...(crossBrowserEnabled
      ? [
          {
            name: 'ui-firefox',
            testDir: './tests/ui',
            dependencies: ['warmup'],
            use: { ...devices['Desktop Firefox'] },
          },
          {
            name: 'ui-webkit',
            testDir: './tests/ui',
            dependencies: ['warmup'],
            use: { ...devices['Desktop Safari'] },
          },
        ]
      : []),
  ],
});
