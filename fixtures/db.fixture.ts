import { test as base } from '@playwright/test';
import { SqlServerClient, isDbConfigured } from '../db/SqlServerClient';
import { getConfig } from '../utils/envConfig';

type DbFixtures = {
  // SQL Server client for database validation. Skips the test when the database is not configured.
  db: SqlServerClient;
};

type DbWorkerFixtures = {
  // One connection pool per worker, opened on the first query and closed when the worker ends
  dbClient: SqlServerClient | undefined;
};

/**
 * Database fixtures. Specs that only query the database import `test` from here, so no browser is
 * started. Specs that mix UI and DB checks import fixtures/base.fixture.ts, which includes these.
 */
export const test = base.extend<DbFixtures, DbWorkerFixtures>({
  dbClient: [async ({}, use) => {
    const cfg = getConfig().db;
    const client = isDbConfigured(cfg) ? new SqlServerClient(cfg) : undefined;
    await use(client);
    await client?.close();
  }, { scope: 'worker' }],

  db: async ({ dbClient }, use, testInfo) => {
    testInfo.skip(!dbClient, 'Database not configured: set DB_SERVER, DB_NAME, DB_USER and DB_PASSWORD (see .env.example)');
    await use(dbClient!);
  },
});

export { expect } from '@playwright/test';
