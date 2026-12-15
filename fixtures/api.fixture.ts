import { test as base } from '@playwright/test';
import { ApiClient } from '../api/ApiClient';
import { getConfig } from '../utils/envConfig';

type ApiFixtures = {
  // Client for the backend API: config apiBaseURL (API_BASE_URL) with the bearer token from API_TOKEN
  api: ApiClient;
};

/**
 * API-only fixtures. Specs that only call the API import `test` from here, so no browser
 * is started. Specs that mix UI and API import fixtures/base.fixture.ts, which includes these.
 */
export const test = base.extend<ApiFixtures>({
  api: async ({ playwright }, use) => {
    const config = getConfig();
    if (!config.apiBaseURL) throw new Error('apiBaseURL is not set: add it to config/default.json or set API_BASE_URL');

    const context = await playwright.request.newContext({
      baseURL: config.apiBaseURL,
      ignoreHTTPSErrors: true,
      extraHTTPHeaders: {
        Accept: 'application/json',
        ...(config.apiToken ? { Authorization: `Bearer ${config.apiToken}` } : {}),
      },
    });
    await use(new ApiClient(context));
    await context.dispose();
  },
});

export { expect } from '@playwright/test';
