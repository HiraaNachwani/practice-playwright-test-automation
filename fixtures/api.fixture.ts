import { test as base, APIRequestContext } from '@playwright/test';
import { getConfig } from '../utils/envConfig';

type ApiFixtures = {
  // Playwright's own HTTP client on apiBaseURL (API_BASE_URL), with the bearer token from API_TOKEN
  api: APIRequestContext;
};

/**
 * API-only fixtures. Specs that only call the API import `test` from here, so no browser
 * is started. Specs that mix UI and API import fixtures/base.fixture.ts, which includes these.
 * Every request and response is recorded in the trace, so a failure shows what the server answered.
 */
export const test = base.extend<ApiFixtures>({
  api: async ({ playwright }, use) => {
    const config = getConfig();
    const api = await playwright.request.newContext({
      baseURL: config.apiBaseURL,
      // Fail a hung request after 15 s instead of using up the whole test timeout
      timeout: 15_000,
      extraHTTPHeaders: {
        Accept: 'application/json',
        ...(config.apiToken ? { Authorization: `Bearer ${config.apiToken}` } : {}),
      },
    });
    await use(api);
    await api.dispose();
  },
});

export { expect } from '@playwright/test';
