# practice-playwright-test-automation

Test automation framework built with **Playwright** and **TypeScript**, with a runnable UI suite for the
public practice site [hiraanachwani.com/practice](https://hiraanachwani.com/practice/).

The framework has three layers, each with working example tests to copy for the next application.

| Layer | What it checks | Fixture | Example tests |
|---|---|---|---|
| **UI** | Pages and user journeys in the browser | one per page, e.g. `practiceFormsPage` | 5 practice scenarios in `tests/practice` |
| **API** | HTTP endpoints: status, headers, response body | `api` | `tests/api/PostsApiTest.spec.ts`, against the public [JSONPlaceholder](https://jsonplaceholder.typicode.com) API |
| **Database** | Data stored in SQL Server | `db` | `tests/db/SqlServerTest.spec.ts`, skipped until a database is configured |

Everything installs from the public npm registry: no tokens, accounts or VPN are needed to run the suite.

---

## Contents

1. [Quick start](#quick-start)
2. [Project structure](#project-structure)
3. [UI tests: the practice suite](#ui-tests-the-practice-suite)
4. [API layer](#api-layer)
5. [Database layer](#database-layer)
6. [Combining UI, API and database checks](#combining-ui-api-and-database-checks)
7. [Configuration and environments](#configuration-and-environments)
8. [Running tests](#running-tests)
9. [Checking stability: parallel, repeated, cross-browser](#checking-stability-parallel-repeated-cross-browser)
10. [Reports](#reports)
11. [Continuous integration](#continuous-integration)
12. [Adding a new test or a new site](#adding-a-new-test-or-a-new-site)
13. [VS Code](#vs-code)
14. [Guides](#guides)

---

## Quick start

```bash
npm ci                    # install dependencies (public packages only)
npx playwright install    # install Chromium, Firefox and WebKit
npm run typecheck         # confirm the suite compiles
npm run practice_test     # run the 5 practice tests in Chromium
npm run api_test          # run the API example
```

---

## Project structure

```
config/default.json          settings shared by every environment, without secrets: baseURL, API base URL, database server
config/<env>.json            only what differs for one environment (qa, stage)
testdata/<area>/             JSON test data, imported by the spec: import td from '../../testdata/<area>/<file>.json'

fixtures/base.fixture.ts     main fixture file: one fixture per page and config, plus the api and db fixtures below
fixtures/api.fixture.ts      api fixture only (no browser)
fixtures/db.fixture.ts       db fixture only (no browser)

pages/BasePage.ts            UI: what every page shares (the page, open(path))
pages/<area>/                UI: one class per page, extending BasePage, with its locators, user actions and checks
api/                         API: ApiClient, and one endpoint class per resource (api/posts/PostsApi.ts)
db/                          Database: SqlServerClient (SQL Server, mssql driver)

tests/practice/              UI specs for the practice site
tests/api/                   API example spec
tests/db/                    Database example spec

utils/                       config loader (envConfig.ts) and the summary email reporter (sendExecutionEmail.ts)
.github/workflows/           CI pipeline (GitHub Actions)
Jenkinsfile                  CI pipeline (Jenkins), see docs/Jenkins_Setup_Guide.md
docs/                        guides: Jenkins setup, test generation with Claude in Chrome, interview questions
.github/agents, .claude      guidance for AI agents that write and fix tests
```

---

## UI tests: the practice suite

**What it's for.** Five end-to-end UI scenarios, one per topic of the practice site. They show the
framework's standards on pages anyone can open.

**Where the code lives.** One Page Object class per page, plus data and specs:

| Part | Location | Contains |
|---|---|---|
| Pages | `pages/practice/Practice<Topic>Page.ts`, extending `pages/BasePage.ts` | Locators (`readonly` fields), what a user does and what the test checks; `open(path)` comes from `BasePage` |
| Page fixtures | `fixtures/base.fixture.ts` | One fixture per page, e.g. `practiceFormsPage`, built only for tests that ask for it |
| Test data | `testdata/practice/practice<Topic>TestData.json` | Paths, inputs and expected texts |
| Specs | `tests/practice/Practice<Topic>Test.spec.ts` | One scenario per topic, a `test.step` per business step |

Page classes call Playwright directly: `locator.click()`, `locator.fill()`, and `expect` with a name,
e.g. `await expect.soft(locator, 'Sign-up result').toHaveText(expected)`. The report and trace list every
action and check on their own. `expect.soft` records a failure and continues; plain `expect` stops the
test. Actions are never soft: a failed click stops the test at the real cause.

| Scenario | Spec | What it covers |
|---|---|---|
| Sign-up form validation | `PracticeFormsTest` | Required errors, field-specific errors, successful sign-up |
| Mouse and keyboard actions | `PracticeButtonsTest` | Click count, double-click, right-click menu, hover menu, tooltip, key press, disabled and toggle buttons |
| Browser and modal dialogs | `PracticeAlertsTest` | Alert, confirm (OK and Cancel), prompt (answer and cancel), delayed alert, modal dialog |
| Frames and windows | `PracticeFramesWindowsTest` | Iframe, nested iframe, new tab, popup window |
| Web tables | `PracticeTablesTest` | Count and sum a column, sort both ways, find a row across pages, row actions |

**How it works.** `baseURL` comes from `config/default.json`, so specs open pages with short paths such as
`'/practice/forms'`. Each test starts with a fresh browser context. Browser dialogs (alert, confirm,
prompt) block the page until answered, so `PracticeAlertsPage` registers a one-time handler *before*
each click and returns the dialog's type and message for the test to check; the delayed alert uses the
same handler, with no fixed wait. New tabs and popups are caught by waiting for the `page` / `popup`
event before the click.

**Example.**

```ts
import { test } from '../../fixtures/base.fixture';
import td from '../../testdata/practice/practiceFormsTestData.json';   // typed from the file itself

test('Sign-up welcomes a valid user', { tag: ['@practice'] }, async ({ practiceFormsPage: forms }) =>
{
  await forms.open(td.path);
  await forms.fillSignUp('qa_automation', 'qa.automation@example.com');
  await forms.acceptTerms();
  await forms.submitSignUp();
  await forms.verifySignUpResult(td.welcome);
});
```

**Configuration.** `baseURL` in `config/default.json`, or `BASE_URL`. Default `https://hiraanachwani.com`.

**Run.**

```bash
npm run practice_test               # Chromium
npm run practice_test_all_browsers  # Chromium, Firefox, WebKit
npm run practice_smoke_test         # @smoke only
```

---

## API layer

**What it's for.** Testing HTTP endpoints directly, without the browser: status codes, headers,
response bodies and access rules. API tests are fast, so they suit checks that don't need the UI.

**Where the code lives.**

| Part | Location | Contains |
|---|---|---|
| Client | `api/ApiClient.ts` | `get`, `post`, `put`, `patch`, `delete`, `getJson`, `postJson` |
| Endpoint classes | `api/<area>/` | One class per group of endpoints, e.g. `api/posts/PostsApi.ts` |
| Example spec | `tests/api/PostsApiTest.spec.ts` | Read, filter, create, and a 404 negative case |
| Test data | `testdata/api/postsApiTestData.json` | Ids, counts and the payload to create |
| Fixture | `fixtures/api.fixture.ts` (also in `base.fixture.ts`) | `api` |

**How it works.** The `api` fixture is an `ApiClient` on `apiBaseURL` that sends
`Authorization: Bearer <API_TOKEN>`. `get`, `post` and the other methods return Playwright's
`APIResponse`, so the test decides what status to expect. `getJson` and `postJson` fail the test on any
status other than 2xx and return the parsed body. Every call shows as a step in the report, and a failed
response is attached to it. To call the site with the browser's own session (cookies), wrap the page's
context: `new ApiClient(page.request)`.

Paths are resolved against the base URL. A path starting with `/` replaces any path in the base URL, so
when the base URL ends in a path (`https://host/api/v1/`), write paths without the slash (`orders/1`).

**Example** (from `tests/api/PostsApiTest.spec.ts`).

```ts
import { test, expect } from '../../fixtures/api.fixture';
import { PostsApi } from '../../api/posts/PostsApi';

test('Get a post by id returns the expected record', { tag: ['@api'] }, async ({ api }) =>
{
  const res = await new PostsApi(api).getPostResponse(1);
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('application/json');
});
```

Specs that only call the API import `test` from `fixtures/api.fixture.ts`, so no browser starts, and
`playwright.config.ts` runs `tests/api` and `tests/db` once, in their own `api-db` project, not once per browser.
Run them alone with `npm run api_test`, `npm run db_test` or `npx playwright test --project=api-db`.

**Configuration.** `apiBaseURL` in `config/default.json`, or `API_BASE_URL`. The token is a secret, so it
comes only from the `API_TOKEN` environment variable (`.env` locally, a credential in CI).
The example points at `https://jsonplaceholder.typicode.com/`, a public fake API that needs no token
(it accepts writes but does not store them). Change it to your API's address when you add real tests.

**Run.** `npm run api_test`

---

## Database layer

**What it's for.** Checking the data an application stored in SQL Server, for example that an order
placed in the UI was saved with the right status and total.

**Where the code lives.**

| Part | Location | Contains |
|---|---|---|
| Client | `db/SqlServerClient.ts` | `query`, `queryOne`, `scalar` |
| Fixture | `fixtures/db.fixture.ts` (also in `base.fixture.ts`) | `db` |
| Example spec | `tests/db/SqlServerTest.spec.ts` | Connection, server version, a parameterised query (system views, works on any server) |
| Test data | `testdata/db/sqlServerTestData.json` | Expected system databases, minimum version |

**How it works.** Each worker opens one connection pool to SQL Server, on the first query only, and
closes it when the worker ends. The three methods differ only in what they return:

| Method | Returns |
|---|---|
| `query<T>(sql, params)` | All rows |
| `queryOne<T>(sql, params)` | The first row, or `undefined` |
| `scalar<T>(sql, params)` | The first column of the first row, e.g. a `COUNT(*)` |

Pass values as named parameters (`@orderNo` in the SQL, `{ orderNo }` in the call), never inside the
SQL text. Parameters are sent to the server separately, so quotes and special characters are safe.
Every query shows as a step in the report. If the database is not configured, tests that use `db` are
**skipped**, with the reason in the report.

**Example.** The example spec checks system views, so it runs against any SQL Server. An application
check looks like this:

```ts
import { test, expect } from '../../fixtures/db.fixture';

test('Order is saved as submitted', { tag: ['@db'] }, async ({ db }) =>
{
  // Table and column names are illustrative: use the application's schema
  const order = await db.queryOne<{ Status: string }>(
    'SELECT Status FROM dbo.Orders WHERE OrderNumber = @orderNo', { orderNo: 'WEB-1001' });
  expect(order?.Status).toBe('Submitted');
});
```

**Configuration.** The `"db"` section of `config/default.json`, or these variables:

| Variable | Meaning | Default |
|---|---|---|
| `DB_SERVER` | Server host name | none (tests skip) |
| `DB_PORT` | Port | `1433` |
| `DB_NAME` | Database name | none (tests skip) |
| `DB_USER`, `DB_PASSWORD` | SQL Server login | none (tests skip) |
| `DB_ENCRYPT` | Encrypted connection (needed for Azure SQL) | `true` |
| `DB_TRUST_SERVER_CERTIFICATE` | Accept a self-signed server certificate | `false` |

Use a **read-only login** (`db_datareader` role). The client does not block statements that change data.

**Run.** `DB_SERVER=... DB_NAME=... DB_USER=... DB_PASSWORD=... npm run db_test`. Without these, the
tests are reported as skipped.

---

## Combining UI, API and database checks

`fixtures/base.fixture.ts` gives one `test` with every fixture, so a single test can act in the UI and
check the result through the API and in the database. Fixtures are created only when a test asks for
them, so the practice tests never connect to an API or a database.

```ts
import { expect } from '@playwright/test';
import { test } from '../../fixtures/base.fixture';

test('Order placed in the UI is stored', async ({ page, api, db }) =>
{
  const orderNo = await placeOrderInUi(page);   // your helper: checkout steps through your page classes

  const order = await api.getJson<{ status: string }>(`orders/${orderNo}`);   // illustrative endpoint
  expect(order.status).toBe('Submitted');

  const status = await db.scalar<string>(   // illustrative table
    'SELECT Status FROM dbo.Orders WHERE OrderNumber = @orderNo', { orderNo });
  expect(status).toBe('Submitted');
});
```

| The spec uses | Import `test` from | Browser |
|---|---|---|
| UI, or UI with API/DB | `fixtures/base.fixture.ts` | Yes |
| API only | `fixtures/api.fixture.ts` | No |
| Database only | `fixtures/db.fixture.ts` | No |

---

## Configuration and environments

Settings are read from `config/default.json`, shared by every environment. `config/<env>.json` holds
only what differs for that environment: its top-level keys replace the default ones (both are empty
today, because qa and stage are the same site). Any value can be overridden by an environment variable,
so secrets never have to be committed. `.env.example` lists every variable: copy it to `.env` for local
runs (`playwright.config.ts` loads it; it is git-ignored). Variables set in the shell or CI win over `.env`.

| Setting | Config file key | Environment variable |
|---|---|---|
| Environment | `config/<env>.json` (must exist) | `ENV`: `qa` or `stage` (default `stage`) |
| Site under test | `baseURL` | `BASE_URL` |
| API | `apiBaseURL` | `API_BASE_URL`, `API_TOKEN` (secret: environment only) |
| Database | `db` (no password) | `DB_*`, `DB_PASSWORD` environment only (see [Database layer](#database-layer)) |
| Summary email | none | `SEND_EMAIL=true`, `SMTP_*`, `EMAIL_TO` |

**Test data** lives in `testdata/<area>/<file>.json` and is imported by the spec:
`import td from '../../testdata/<area>/<file>.json'`. TypeScript reads the types from the file, so a
renamed or missing field fails `npm run typecheck`. If one environment ever needs different values, put
only those in `testdata/<area>/<env>/<file>.json` and load the data with
`getTestData<typeof td>('<area>', '<file>')` instead: its top-level keys replace the shared ones.

---

## Running tests

| Command | Runs |
|---|---|
| `npm test` | Every spec: practice tests in every browser, API and DB examples once |
| `npm run practice_test` | Practice tests in Chromium |
| `npm run practice_test_all_browsers` | Practice tests in Chromium, Firefox and WebKit |
| `npm run practice_smoke_test` | Practice tests tagged `@smoke` |
| `npm run api_test` | API example |
| `npm run db_test` | Database example (skips without `DB_*` settings) |
| `npm run stability_check` | The stability check below |
| `npm run typecheck` | TypeScript check of the whole suite |
| `npx playwright test --list` | Lists tests without running them |
| `npx playwright test --ui` | Watch each step in Playwright's UI mode |

Prefix any command with `ENV=qa` or `ENV=stage` to choose the environment.

`testDir` in `playwright.config.ts` is `./tests`: Playwright finds every spec under it. A path on the
command line, such as `tests/practice`, filters those specs; it does not replace `testDir`.

| Tag | Meaning |
|---|---|
| `@practice` | Practice site tests |
| `@api` | API tests |
| `@db` | Database tests |
| `@smoke` | Short check that the main journey works |
| `@regression` | Full functional coverage |

---

## Checking stability: parallel, repeated, cross-browser

Before a new test is merged, run it several times, in every browser, in parallel, with retries **off**.
A retry can hide a flaky test; `--repeat-each` exposes it.

```bash
npm run stability_check
# = npx playwright test tests/practice --project=chromium --project=firefox --project=webkit \
#     --workers=3 --repeat-each=3 --retries=0
```

| Option | Why |
|---|---|
| `--project=chromium --project=firefox --project=webkit` | Cross-browser: the same test in every engine |
| `--workers=3` | Parallel: finds tests that share data or state |
| `--repeat-each=3` | Each test runs 3 times: finds timing problems |
| `--retries=0` | Any failure counts; nothing is hidden by a retry |

A test is stable when every run passes. To see which failures a retry would hide, run once more with
`--retries=3`: the report marks those tests **flaky**. Fix them rather than relying on the retry.

---

## Reports

| Output | Location | Open with |
|---|---|---|
| Playwright HTML report | `playwright-report/` | `npx playwright show-report` |
| JUnit XML (for CI) | `junit-results/results.xml` | Jenkins Test Results, or any CI |
| Summary email | Sent to `EMAIL_TO` | Only when `SEND_EMAIL=true`: counts plus a link to the CI run |

On failure, the report holds a screenshot, a video and a trace (`npx playwright show-trace <file>`).
Report history lives in CI: GitHub Actions keeps each run's report as an artifact for 30 days, and
Jenkins keeps it with each build.

---

## Continuous integration

### GitHub Actions

`.github/workflows/PlayWright.yml` runs on push and pull request to `main` and `stage`, every night at
21:00 IST, and on demand (environment, browser or `all`, test path, tag, repeat-each, retries). It runs
`npm ci`, `npm run typecheck`, installs the chosen browsers, runs the tests and uploads the HTML report. No secrets are needed; set the `BASE_URL` variable only to test another host.

### Jenkins

The `Jenkinsfile` runs the same steps inside the official Playwright Docker image
(`mcr.microsoft.com/playwright:v1.59.1-noble`, matching the locked Playwright version), so agents need
no browser installs and no credentials.

| Item | Jenkins |
|---|---|
| Parameters | `ENV`, `BROWSER` (or `all`), `TEST_PATH` (default: whole suite), `GREP`, `WORKERS`, `REPEAT_EACH`, `RETRIES`, `SEND_EMAIL` |
| Secrets | None required; optional `playwright-<ENV>-<VARIABLE>` Secret text credentials, e.g. `playwright-qa-API_TOKEN` |
| Reports | JUnit test results, Playwright HTML report, archived traces and videos |
| Schedule | 21:00 IST nightly on `stage` |
| Stability check | `BROWSER` = `all`, `REPEAT_EACH` = `3`, `RETRIES` = `0` |

Setup, step by step: [docs/Jenkins_Setup_Guide.md](docs/Jenkins_Setup_Guide.md).

---

## Adding a new test or a new site

| Step | UI | API | Database |
|---|---|---|---|
| 1. Add the building block | A page class in `pages/<area>/` extending `BasePage`, with its locators as fields | Endpoint class in `api/<area>/` | Nothing: write the query in the test or a helper |
| 2. Add behaviour | Actions and checks as methods of the page class, and a fixture for it in `fixtures/base.fixture.ts` | Methods on the endpoint class | Optional query helpers |
| 3. Add test data | `testdata/<area>/<file>.json` (plus `testdata/<area>/<env>/` only for values that differ) | Same | Same |
| 4. Write the spec | `tests/<area>/<Name>Test.spec.ts` | `tests/api/<Name>Test.spec.ts` | `tests/db/<Name>Test.spec.ts` |
| 5. Import `test` from | `fixtures/base.fixture.ts` | `fixtures/api.fixture.ts` | `fixtures/db.fixture.ts` |
| 6. Tag it | `@<area>`, `@smoke` / `@regression` | `@api` | `@db` |

Then run `npm run typecheck`, the new spec on its own, and the
[stability check](#checking-stability-parallel-repeated-cross-browser) before committing.

**A site with a login.** Add a fixture file that extends `fixtures/base.fixture.ts`: override `baseURL`,
sign in **once per worker** in a worker-scoped fixture that saves the browser session
(`context.storageState({ path })`) to `auth/<area>_worker<N>.json`, and pass that file as `storageState`.
Tests then start signed in, and parallel workers never share a session. Keep credentials in
environment variables, never in files.

---

## VS Code

Install the **Playwright Test for VS Code** extension (`ms-playwright.playwright`), run `npm ci`, then
open the **Testing** view: it lists the specs under `tests/` and runs or debugs them with a click. The
workspace settings turn off Python test discovery, which would otherwise look for Python tests in
`tests/`.

---

## Guides

| File | What it covers |
|---|---|
| [`docs/Claude_Chrome_Test_Generation_Guide.md`](docs/Claude_Chrome_Test_Generation_Guide.md) | Setting up Claude in Chrome, and a prompt that turns a login page and test credentials into tests in this framework's structure, checked for stability |
| [`docs/Jenkins_Setup_Guide.md`](docs/Jenkins_Setup_Guide.md) | Running the suite on Jenkins |
| [`docs/Framework_Interview_Questions.md`](docs/Framework_Interview_Questions.md) | 20 senior-level interview questions answered with this framework |
