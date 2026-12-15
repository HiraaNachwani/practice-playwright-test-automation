import { defineConfig, devices } from '@playwright/test';
import { getConfig } from './utils/envConfig';

/**
 * Playwright configuration.
 *
 * Usage:
 *   npx playwright test                                   # all specs under tests/, every browser, ENV=stage
 *   ENV=qa npx playwright test --project=chromium         # one browser, qa test data
 *   npx playwright test tests/practice/PracticeFormsTest.spec.ts
 *
 * @see https://playwright.dev/docs/test-configuration
 */

// Environment: selects config/<env>.json and testdata/<area>/<env>/ (lower case: file names are case-sensitive on Linux)
const ENV = process.env.ENV ?? 'stage';

// Post-run execution email: off unless SEND_EMAIL=true
const SEND_EMAIL = process.env.SEND_EMAIL ?? 'false';

// Propagate so getConfig() / getTestData() (utils/envConfig.ts) and the email reporter see them
process.env.TEST_ENV = ENV;
process.env.SEND_EMAIL = SEND_EMAIL;

const config = getConfig();
const viewport = { width: 1550, height: 780 };

const browserlessSpecs = /tests[\\/](api|db)[\\/]/;

export default defineConfig({
  testDir: './tests',

  // Retry once on CI; none locally, so flaky tests are visible while developing
  retries: process.env.CI ? 1 : 0,

  workers: process.env.CI ? 2 : 3,

  // Tests inside one file run in order; files run in parallel
  fullyParallel: false,

  // Prevent an accidentally committed test.only from passing CI
  forbidOnly: !!process.env.CI,

  timeout: 60 * 1000,
  expect: { timeout: 10 * 1000 },

  reporter: [
    ['html', { open: 'never' }],
    ['./utils/archiveReporter.ts'],
    ['list', { printSteps: true }],
    ['allure-playwright'],
    ['json', { outputFile: 'results.json' }],
    // JUnit XML for CI test trends (Jenkins junit step)
    ['junit', { outputFile: 'junit-results/results.xml' }],
    // MUST stay last: reads results.json (written by the 'json' reporter above)
    // to build the chart and email the execution summary.
    ['./utils/sendExecutionEmail.ts'],
  ],

  use: {
    baseURL: config.baseURL,
    // Headed locally so you can watch; headless on CI, whose runners have no display
    headless: !!process.env.CI,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    viewport,
    ignoreHTTPSErrors: true,
  },

  // API and DB specs start no browser, so they run once (in the chromium project), not per browser
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport }, testIgnore: browserlessSpecs },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport }, testIgnore: browserlessSpecs },
  ],
});
