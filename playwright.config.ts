import fs from 'fs';
import { defineConfig, devices } from '@playwright/test';
import { getConfig } from './utils/envConfig';

/**
 * Playwright configuration.
 *
 * Usage:
 *   npx playwright test                                   # all specs under tests/, every browser, ENV=stage
 *   ENV=qa npx playwright test --project=chromium         # one browser, qa test data
 *   npx playwright test --project=api-db                  # API and DB specs only (no browser)
 *   npx playwright test tests/practice/PracticeFormsTest.spec.ts
 *
 * @see https://playwright.dev/docs/test-configuration
 */

// Local settings and secrets from .env (copy .env.example). Variables already set in the shell or CI win.
if (fs.existsSync('.env')) process.loadEnvFile('.env');

const config = getConfig();
// The browser projects' window size; set per project because the device presets carry their own
const viewport = { width: 1550, height: 780 };

// API and DB specs start no browser: they run once, in their own project, not once per browser
const apiDbSpecs = /tests[\\/](api|db)[\\/].*\.spec\.ts$/;

export default defineConfig({
  testDir: './tests',

  // Retry once on CI; none locally, so flaky tests are visible while developing
  retries: process.env.CI ? 1 : 0,

  workers: process.env.CI ? 2 : 3,

  // Every test opens its own page, so all tests can run in parallel
  fullyParallel: true,

  // Prevent an accidentally committed test.only from passing CI
  forbidOnly: !!process.env.CI,

  timeout: 60 * 1000,
  expect: { timeout: 10 * 1000 },

  reporter: [
    ['list', { printSteps: true }],
    ['html', { open: 'never' }],
    // JUnit XML for CI test results and trends (Jenkins junit step)
    ['junit', { outputFile: 'junit-results/results.xml' }],
    // Summary email, only when SEND_EMAIL=true
    ['./utils/sendExecutionEmail.ts'],
  ],

  use: {
    baseURL: config.baseURL,
    // Headed locally so you can watch; headless on CI, whose runners have no display
    headless: !!process.env.CI,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    ignoreHTTPSErrors: true,
  },

  projects: [
    { name: 'api-db', testMatch: apiDbSpecs },
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport }, testIgnore: apiDbSpecs },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport }, testIgnore: apiDbSpecs },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport }, testIgnore: apiDbSpecs },
  ],
});
