# practice-playwright-test-automation

Test automation framework built with **Playwright** and **TypeScript**, with a runnable UI suite for the
public practice site [hiraanachwani.com/practice](https://hiraanachwani.com/practice/).

| Layer | What it checks | Fixture | Example tests |
|---|---|---|---|
| **UI** | Pages and user journeys in the browser | one per page, e.g. `practiceFormsPage` | 24 tests in `tests/practice` |
| **API** | HTTP endpoints: status, headers, response body | `api` | `tests/api`, against the public [JSONPlaceholder](https://jsonplaceholder.typicode.com) API |
| **Database** | Data stored in SQL Server | `db` | `tests/db`, skipped until a database is configured |

Everything installs from the public npm registry: no tokens, accounts or VPN are needed to run the suite.

## Contents

1. [Quick start](#quick-start)
2. [Project structure](#project-structure)
3. [Writing UI tests](#writing-ui-tests)
4. [API tests](#api-tests)
5. [Database tests](#database-tests)
6. [Configuration](#configuration)
7. [Running tests](#running-tests)
8. [Reports and CI](#reports-and-ci)
9. [Adding a new test or a new site](#adding-a-new-test-or-a-new-site)
10. [Guides](#guides)

---

## Quick start

```bash
npm ci                    # install dependencies (public packages only)
npx playwright install    # install Chromium, Firefox and WebKit
npm run typecheck         # confirm the suite compiles
npm run practice_test     # run the 24 practice tests in Chromium
npm run api_test          # run the API example
```

---

## Project structure

```
config/default.json          settings shared by every environment (no secrets): baseURL, apiBaseURL
config/<env>.json            only what differs for one environment (qa, stage)
testdata/<area>/             JSON test data, imported by the spec

pages/BasePage.ts            what every page shares: the Playwright page and open(path)
pages/<area>/                one class per page: its locators, and actions that take several steps
fixtures/base.fixture.ts     one fixture per page, plus the api and db fixtures below
fixtures/api.fixture.ts      api: Playwright's HTTP client on apiBaseURL (no browser)
fixtures/db.fixture.ts       db: SQL Server client (no browser)
db/SqlServerClient.ts        query, queryOne, scalar

tests/practice/              UI specs for the practice site
tests/api/, tests/db/        API and database examples

utils/envConfig.ts           reads config/*.json, .env and environment variables
utils/sendExecutionEmail.ts  optional summary email after a run
.github/workflows/, Jenkinsfile   CI pipelines (GitHub Actions, Jenkins)
docs/                        guides: Jenkins setup, test generation with Claude in Chrome, interview questions
.github/agents, .claude      guidance for AI agents that write and fix tests
```

---

## Writing UI tests

**Page Object Model: pages know how to find and operate the page; specs say what should happen.** A
page class lists the page's elements as `readonly` fields, one line each (or methods, such as
`taskRow(task)`, for elements found by a value), and keeps actions that take several steps (filling a
form, answering a dialog, paging through a table). Specs contain no selectors: they act through the page
class and hold the assertions, so the expected result is visible in the test itself.

```ts
// pages/practice/PracticeFormsPage.ts
export class PracticeFormsPage extends BasePage
{
  readonly signUpButton = this.page.locator('#signup-form').getByRole('button', { name: 'Sign up' });
  readonly result = this.page.getByTestId('signup-result');
  // ...

  async fillSignUp(username: string, email: string)
  {
    await this.username.fill(username);
    await this.email.fill(email);
  }
}
```

```ts
// tests/practice/PracticeFormsTest.spec.ts
import { test, expect } from '../../fixtures/base.fixture';
import td from '../../testdata/practice/practiceFormsTestData.json';   // typed from the file itself

test.describe('Forms page', { tag: ['@practice', '@regression'] }, () =>
{
  test.beforeEach(async ({ practiceFormsPage: forms }) =>
  {
    await forms.open(td.path);
  });

  test('FORMS-TC03 Valid details with the terms accepted show a welcome message', { tag: '@smoke' }, async ({ practiceFormsPage: forms }) =>
  {
    await forms.fillSignUp(td.valid.username, td.valid.email);
    await forms.acceptTermsCheckbox.check();
    await forms.signUpButton.click();

    await expect(forms.result).toHaveText(td.welcome);
  });
});
```

**Conventions**

- **One test per behaviour**, titled `<AREA>-TC<nn> <what should happen>`. IDs are unique across the
  suite and never reused; a new test takes the next free number. Run one with `--grep FORMS-TC03`.
- **Each test opens its own page** in `test.beforeEach`, so tests are independent and run in parallel.
- **Plain `expect`** stops at the first wrong value. Use `expect.soft` only for several independent
  values checked together, such as the three salary totals in `TABLES-TC01`.
- **No fixed waits.** `expect` retries until the page is right. Browser dialogs are answered by a handler
  registered *before* the click (`clickAndAnswerDialog`); new tabs and popups are awaited the same way.
- **Tags** go on the `describe`: `['@<area>', '@regression']`, plus `@smoke` on the main journey only.

| Page | Spec | Tests |
|---|---|---|
| Sign-up form | `PracticeFormsTest` | `FORMS-TC01`–`TC03`: required errors, field errors, successful sign-up |
| Buttons and mouse actions | `PracticeButtonsTest` | `BUTTONS-TC01`–`TC07`: click count, double-click, right-click menu, hover menu, tooltip, key press, disabled and toggle buttons |
| Alerts and dialogs | `PracticeAlertsTest` | `ALERTS-TC01`–`TC05`: alert, confirm, prompt, delayed alert, pop-up dialog |
| Frames and windows | `PracticeFramesWindowsTest` | `FRAMES-TC01`–`TC04`: iframe, nested iframe, new tab, popup window |
| Web tables | `PracticeTablesTest` | `TABLES-TC01`–`TC05`: count and sum, sort both ways, find an order across pages, missing order, row actions |

---

## API tests

The `api` fixture is Playwright's own HTTP client (`APIRequestContext`) on `apiBaseURL`, sending
`Authorization: Bearer <API_TOKEN>` when a token is set. A request that hangs fails after 15 seconds.
Every request and response is recorded in the trace, so a failure shows what the server answered.

```ts
import { test, expect } from '../../fixtures/api.fixture';

test('API-TC04 Asking for a post that does not exist returns 404', async ({ api }) =>
{
  const res = await api.get('posts/999999');
  expect(res.status()).toBe(404);
});
```

Write paths **without** a leading `/` (`posts/1`): a leading slash replaces any path in the base URL.
API and DB specs run once, in their own `api-db` project, not once per browser.

The example points at `https://jsonplaceholder.typicode.com/`, a public fake API that needs no token (it
accepts writes but does not store them). Change `apiBaseURL` to your API when you add real tests.

---

## Database tests

`db` is a SQL Server client with one connection pool per worker, opened on the first query.

| Method | Returns |
|---|---|
| `query<T>(sql, params)` | All rows |
| `queryOne<T>(sql, params)` | The first row, or `undefined` |
| `scalar<T>(sql, params)` | The first column of the first row, e.g. a `COUNT(*)` |

```ts
// Table and column names are illustrative: use the application's schema
const status = await db.scalar<string>('SELECT Status FROM dbo.Orders WHERE OrderNumber = @orderNo', { orderNo });
expect(status).toBe('Submitted');
```

Pass values as named parameters (`@orderNo`), never inside the SQL text. Use a **read-only login**
(`db_datareader`): the client does not block statements that change data. Without the settings below,
tests that use `db` are **skipped**, with the reason in the report.

| Variable | Meaning | Default |
|---|---|---|
| `DB_SERVER`, `DB_NAME` | Server host and database | none (tests skip) |
| `DB_USER`, `DB_PASSWORD` | SQL Server login | none (tests skip) |
| `DB_PORT` | Port | `1433` |
| `DB_ENCRYPT` | Encrypted connection (needed for Azure SQL) | `true` |
| `DB_TRUST_SERVER_CERTIFICATE` | Accept a self-signed certificate | `false` |

A test can combine all three layers by importing `test` from `fixtures/base.fixture.ts` and asking for
a page fixture, `api` and `db`. Fixtures are created only when a test asks for them.

---

## Configuration

`config/default.json` holds the settings shared by every environment. `ENV` (`qa` or `stage`, default
`stage`) selects `config/<env>.json`, which holds only what differs: both are empty today, because qa
and stage are the same site. A misspelt `ENV` stops the run with a clear error.

Environment variables win over the files, so secrets never have to be committed. Copy `.env.example` to
`.env` for local runs: `playwright.config.ts` loads it, and it is git-ignored. Variables set in the shell
or CI win over `.env`.

| Setting | Config file key | Environment variable |
|---|---|---|
| Site under test | `baseURL` | `BASE_URL` |
| API | `apiBaseURL` | `API_BASE_URL`; `API_TOKEN` (secret, environment only) |
| Database | none | `DB_*` (see [Database tests](#database-tests)) |
| Summary email | none | `SEND_EMAIL=true`, `SMTP_*`, `EMAIL_FROM`, `EMAIL_TO` |

**Test data** is JSON in `testdata/<area>/`, imported by the spec
(`import td from '../../testdata/<area>/<file>.json'`). TypeScript reads the types from the file, so a
renamed field fails `npm run typecheck`.

---

## Running tests

| Command | Runs |
|---|---|
| `npm test` | Everything: practice tests in every browser, API and DB examples once |
| `npm run practice_test` | Practice tests in Chromium |
| `npm run practice_test_all_browsers` | Practice tests in Chromium, Firefox and WebKit |
| `npm run practice_smoke_test` | Tests tagged `@smoke` |
| `npm run api_test` / `npm run db_test` | API / database examples |
| `npm run stability_check` | Every practice test 3 times in every browser, retries off |
| `npm run typecheck` | TypeScript check of the whole suite |
| `npx playwright test --grep FORMS-TC03` | One test, by its ID |
| `npx playwright test --ui` | Playwright's UI mode, to watch each step |

Locally the browser is visible; on CI (`CI=true`) it runs headless. Prefix a command with `ENV=qa` to
choose the environment. In VS Code, the **Playwright Test** extension (`ms-playwright.playwright`) lists
and runs the specs from the **Testing** view.

**Before merging a new test**, run `npm run stability_check`. Retries are off, so a flaky test fails
instead of passing on its second try; fix it rather than relying on a retry.

---

## Reports and CI

| Output | Location | Open with |
|---|---|---|
| Playwright HTML report | `playwright-report/` | `npx playwright show-report` |
| JUnit XML | `junit-results/results.xml` | Jenkins Test Results, or any CI |
| Summary email | Sent to `EMAIL_TO` | Only when `SEND_EMAIL=true`: counts and a link to the CI run |

On failure, the report holds a screenshot, a video and a trace (`npx playwright show-trace <file>`).
Report history lives in CI.

**GitHub Actions** (`.github/workflows/PlayWright.yml`) runs on push and pull request to `main` and
`stage`, every night at 21:00 IST, and on demand (environment, browser or `all`, test path, tag,
repeat-each, retries). It type-checks, runs the tests and keeps the HTML report for 30 days.

**Jenkins** (`Jenkinsfile`) runs the same steps in the official Playwright image
(`mcr.microsoft.com/playwright:v1.66.0-noble`, matching the locked Playwright version), with optional
`playwright-<ENV>-<VARIABLE>` credentials and `SEND_EMAIL`. Setup:
[docs/Jenkins_Setup_Guide.md](docs/Jenkins_Setup_Guide.md).

---

## Adding a new test or a new site

| Step | UI | API | Database |
|---|---|---|---|
| 1. Building block | A page class in `pages/<area>/` extending `BasePage`, with a fixture in `fixtures/base.fixture.ts` | Nothing: call `api` | Nothing: call `db` |
| 2. Test data | `testdata/<area>/<file>.json` | Same | Same |
| 3. Spec | `tests/<area>/<Name>Test.spec.ts` | `tests/api/` | `tests/db/` |
| 4. Import `test` from | `fixtures/base.fixture.ts` | `fixtures/api.fixture.ts` | `fixtures/db.fixture.ts` |

Then run `npm run typecheck`, the new spec on its own, and `npm run stability_check` before committing.

**A site with a login.** Add a fixture file that extends `fixtures/base.fixture.ts`: override `baseURL`,
sign in **once per worker** in a worker-scoped fixture that saves the session
(`context.storageState({ path })`) to `auth/<area>_worker<N>.json`, and pass that file as `storageState`.
Tests then start signed in, and parallel workers never share a session. Keep credentials in
environment variables, never in files.

---

## Guides

| File | What it covers |
|---|---|
| [`docs/Claude_Chrome_Test_Generation_Guide.md`](docs/Claude_Chrome_Test_Generation_Guide.md) | Setting up Claude in Chrome, and a prompt that turns a login page and test credentials into tests in this framework's structure |
| [`docs/Jenkins_Setup_Guide.md`](docs/Jenkins_Setup_Guide.md) | Running the suite on Jenkins |
| [`docs/Framework_Interview_Questions.md`](docs/Framework_Interview_Questions.md) | 20 senior-level interview questions answered with this framework |
