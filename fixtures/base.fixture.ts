import { test as base, mergeTests } from '@playwright/test';
import { PracticeFormsPage } from '../pages/practice/PracticeFormsPage';
import { PracticeButtonsPage } from '../pages/practice/PracticeButtonsPage';
import { PracticeAlertsPage } from '../pages/practice/PracticeAlertsPage';
import { PracticeFramesWindowsPage } from '../pages/practice/PracticeFramesWindowsPage';
import { PracticeTablesPage } from '../pages/practice/PracticeTablesPage';
import { AppConfig, getConfig } from '../utils/envConfig';
import { test as apiTest } from './api.fixture';
import { test as dbTest } from './db.fixture';

type UiFixtures = {
  // One fixture per page, built only when a test asks for it: async ({ practiceFormsPage }) => ...
  practiceFormsPage: PracticeFormsPage;
  practiceButtonsPage: PracticeButtonsPage;
  practiceAlertsPage: PracticeAlertsPage;
  practiceFramesWindowsPage: PracticeFramesWindowsPage;
  practiceTablesPage: PracticeTablesPage;
  // Settings of the current environment (config/default.json + config/<env>.json + environment variables)
  config: AppConfig;
};

const uiTest = base.extend<UiFixtures>({
  practiceFormsPage: async ({ page }, use) => { await use(new PracticeFormsPage(page)); },
  practiceButtonsPage: async ({ page }, use) => { await use(new PracticeButtonsPage(page)); },
  practiceAlertsPage: async ({ page }, use) => { await use(new PracticeAlertsPage(page)); },
  practiceFramesWindowsPage: async ({ page }, use) => { await use(new PracticeFramesWindowsPage(page)); },
  practiceTablesPage: async ({ page }, use) => { await use(new PracticeTablesPage(page)); },

  config: async ({}, use) => {
    await use(getConfig());
  },
});

/**
 * One `test` with every fixture: the page fixtures and `config`, `api` (fixtures/api.fixture.ts) and `db` (fixtures/db.fixture.ts).
 * Fixtures are created only when a test asks for them, so a UI test never connects to the API or the database.
 */
export const test = mergeTests(uiTest, apiTest, dbTest);

export { expect } from '@playwright/test';
