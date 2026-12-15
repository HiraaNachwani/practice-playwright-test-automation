import { test as base, mergeTests } from '@playwright/test';
import { PageActionManager } from '../page_action_manager/PageActionManager';
import { AppConfig, getConfig } from '../utils/envConfig';
import { test as apiTest } from './api.fixture';
import { test as dbTest } from './db.fixture';

type UiFixtures = {
  // Every page of the site, built once per test: pom.practiceFormsPage, pom.practiceTablesPage, ...
  pom: PageActionManager;
  // Settings of the current environment (config/<env>.json + environment variables)
  config: AppConfig;
};

const uiTest = base.extend<UiFixtures>({
  config: async ({}, use) => {
    await use(getConfig());
  },

  pom: async ({ page }, use) => {
    await use(new PageActionManager(page));
  },
});

/**
 * One `test` with every fixture: UI (pom, config), `api` (fixtures/api.fixture.ts) and `db` (fixtures/db.fixture.ts).
 * Fixtures are created only when a test asks for them, so a UI test never connects to the API or the database.
 */
export const test = mergeTests(uiTest, apiTest, dbTest);

export { expect } from '@playwright/test';
