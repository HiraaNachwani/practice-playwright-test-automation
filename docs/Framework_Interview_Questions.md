# Test Automation Framework: Top 20 Interview Questions

Questions for a senior role (about 10 years of experience), answered using this repository:
Playwright + TypeScript, with UI, API and SQL Server layers and a runnable practice suite for
[hiraanachwani.com/practice](https://hiraanachwani.com/practice/). Each answer has three parts:

- **Answer**: what to say, in the order to say it.
- **In this framework**: where to point in the code.
- **Follow-ups**: what interviewers usually ask next.

At this level, interviewers look for *reasons and trade-offs*, not tool features. For every design
choice, be ready to say why you chose it, what it costs, and when you would choose differently.

| # | Topic | Question |
|---|---|---|
| 1 | Architecture | Explain your framework architecture |
| 2 | Architecture | Why split page objects, page actions and a page action manager? |
| 3 | Architecture | How do you use fixtures, and why not just `beforeEach`? |
| 4 | Architecture | How do you manage environments, configuration and secrets? |
| 5 | Parallel run | How do you run tests in parallel and keep them independent? |
| 6 | Parallel run | *Scenario:* tests pass alone but fail in parallel. How do you debug it? |
| 7 | Parallel run | How do you handle login, including 2FA, without slowing every test? |
| 8 | Test data | What is your test data management strategy? |
| 9 | Test data | *Scenario:* parallel tests fight over the same shared accounts |
| 10 | End to end | How do you make end-to-end UI tests reliable? |
| 11 | End to end | How do you deal with flaky tests? |
| 12 | End to end | *Scenario:* a UI suite takes 40 minutes. Make it faster |
| 13 | API | How is your API layer designed, and when do you test at API level instead of UI? |
| 14 | API | How do you validate API responses beyond the status code? |
| 15 | API | *Scenario:* combine UI and API in one test |
| 16 | Database | How is database validation built into the framework? |
| 17 | Database | *Scenario:* the UI shows the order, but the database check fails |
| 18 | CI/CD | How is the suite integrated into CI/CD? |
| 19 | Reporting | How do you report results and triage failures? |
| 20 | Strategy | *Scenario:* you inherit 600 slow, flaky UI tests. What is your plan? |

---

## Framework architecture

### 1. Explain your framework architecture

**Answer.** Describe it in layers, from the test down to the system under test:

1. **Specs** (`tests/`) describe *what* is tested, in business language, tagged by area and type.
2. **Fixtures** (`fixtures/`) supply everything a test needs: pages, an API client, a database
   client, configuration. Tests ask for them by name and never build them.
3. **Business layers**, one per interface:
   - UI: Page Object Model, one page class per page (locators and multi-step actions), one fixture per page.
   - API: Playwright's own `APIRequestContext`, given to tests as the `api` fixture.
   - Database: `SqlServerClient` with parameterised queries.
4. **Configuration and data**: `config/default.json`, per-environment differences, and environment
   variables; JSON test data, typed from the file.
5. **Cross-cutting utilities**: environment config loading and a summary email reporter.
6. **Pipelines**: GitHub Actions and Jenkins, with typecheck, browser and environment selection, and
   report artifacts.

Close with the design principle: *each layer changes for one reason*. A changed locator touches one
page class; a new environment touches one config file; tests do not change for either.

**In this framework.** `README.md` → Project structure; `fixtures/base.fixture.ts`;
`pages/practice/`; `fixtures/api.fixture.ts`; `db/SqlServerClient.ts`. Run
`npm run practice_test` to show it working: 24 tests against a public site.

**Follow-ups.** Why Playwright over Selenium or Cypress? (Auto-waiting, browser contexts for isolation,
built-in API testing, trace viewer, three browser engines, parallel workers out of the box.) What would
you change? (See question 20.)

### 2. How do you apply the Page Object Model, with a fixture for each page?

**Answer.**

- **One page class per page** (Page Object Model) knows *how* to find and operate the page: its
  locators as `readonly` fields, one line each
  (`readonly signUpButton = this.page.locator('#signup-form').getByRole('button', …)`), locators found by
  a value as methods (`taskRow(task)`), and actions that take several steps (`fillSignUp()`,
  `clickAndAnswerDialog()`, `findOrder()`). When the UI changes, only this file changes.
- **Specs say *what* should happen**: they contain no selectors, act through the page class, and hold
  the assertions, so the expected result is visible in the test.
- **One fixture per page** builds the page only for tests that ask for it:
  `async ({ practiceFormsPage }) =>`. Tests never call `new SomePage(page)`.

Trade-offs to name: splitting locators, actions and a manager that builds every page into separate
files was tried here and removed: it meant four files to touch per new page, and every page was built
for every test. Wrapping every click in a one-line method (`clickSignUp()`) or every check in a
`verify…()` method was removed too: it doubled the code without adding meaning. Split a page into
component classes (header, table) when it grows large, not by layer.

**In this framework.** `pages/practice/PracticeFormsPage.ts`, `fixtures/base.fixture.ts`,
`tests/practice/PracticeFormsTest.spec.ts`.

**Follow-ups.** Should assertions live in page classes? (Here, no: a page class that asserts hides the
expected result from the test reader. A check reused by many specs can become a page method.) How do you handle components shared by many pages,
like a header? (A component class used by the pages that contain it.)

### 3. How do you use fixtures, and why not just `beforeEach`?

**Answer.** A fixture is set-up and tear-down packaged under a name. A test lists the fixtures it
needs and Playwright builds only those, in dependency order, then cleans them up.

Advantages over `beforeEach`:

- **On demand**: a test that doesn't use `db` never opens a database connection. The practice tests
  use only page fixtures, so they never touch the API or database layers.
- **Scopes**: `worker` scope runs once per worker process (sign-in, connection pool); `test` scope
  runs per test (page, API context).
- **Composable**: `mergeTests` combines UI, API and DB fixtures into one `test`, while API-only specs
  can import a lighter `test` that starts no browser.
- **Overridable**: a fixture file can extend another and replace single fixtures, e.g. a second site's
  fixture overrides only `baseURL` and `storageState`.
- **Reliable tear-down**: the code after `use()` runs even when the test fails.

**In this framework.** `fixtures/base.fixture.ts` (page fixtures, test-scoped),
`fixtures/db.fixture.ts` (worker-scoped pool, test-scoped `db` that skips when unconfigured),
`fixtures/api.fixture.ts`, combined with `mergeTests(uiTest, apiTest, dbTest)`.

**Follow-ups.** What are `auto` fixtures? (They run without being requested, e.g. one that releases
leased accounts at worker start and end.) How do you skip from a fixture? (`testInfo.skip()` in a
test-scoped fixture, as `db` does.) How do you add a second application with its own login? (A fixture
file per application that extends the base: its own `baseURL`, its own per-worker login and session
file.)

### 4. How do you manage environments, configuration and secrets?

**Answer.**

- Shared non-secret settings in `config/default.json`; `config/qa.json` and `config/stage.json` hold only
  what differs (nothing yet), so a value is never copied into every environment.
- `ENV=qa` selects the environment file; a misspelt `ENV` stops the run. Test data is shared.
- URLs can be overridden by environment variables (`BASE_URL`, `API_BASE_URL`); secrets and the
  database settings (`API_TOKEN`, `DB_*`) come *only* from environment variables, from CI credentials
  or a local `.env` file, so they never enter git.
- `.env.example` documents every variable; `playwright.config.ts` loads a local `.env` with Node's
  built-in `process.loadEnvFile()` (shell and CI variables win); `.gitignore` excludes `.env` and saved
  browser sessions.

**In this framework.** `utils/envConfig.ts` (`currentEnv`, `getConfig`), `.env.example`; Jenkins
reads optional `playwright-<ENV>-<VARIABLE>` credentials and skips the ones that don't exist.

**Follow-ups.** What about a secrets vault? (Same pattern: the pipeline fetches from the vault into
environment variables, and the code doesn't change.) How do you stop someone committing a password?
(Ignored files, empty placeholders in config, secret scanning in the repository.)

---

## Parallel run

### 5. How do you run tests in parallel and keep them independent?

**Answer.** Playwright runs test *files* in parallel across worker processes. Each test gets a fresh
browser context, so cookies and storage are isolated by default. What breaks parallelism is
**shared state outside the browser**: server-side sessions, shared accounts, shared data.

Settings here:

- `workers: 2` on CI, `3` locally; `fullyParallel: true`, so tests inside one file run in parallel too.
- The practice tests share nothing: each opens its own page in `beforeEach` and changes only that page.
  They pass with 3 workers, each test repeated 3 times, in Chromium and WebKit, with retries off.
- For a site with a login: each worker signs in with its own server session and saves it to its own
  file (`auth/<area>_worker<N>.json`); scarce shared accounts are leased (question 9).

To scale beyond one machine: `--shard=1/4` across CI jobs, then merge the blob reports.

**In this framework.** `playwright.config.ts`; `npm run stability_check`.

**Follow-ups.** When would you turn `fullyParallel` off? (When tests in one file must share state in
order, e.g. a serial create-then-delete flow; prefer `test.describe.configure({ mode: 'serial' })` for
just that file.) How do you pick the worker count? (CPU and memory of
the agent, and what the test environment can handle without rate limiting.)

### 6. *Scenario:* tests pass alone but fail in parallel. How do you debug it?

**Answer.** Use a structured approach:

1. **Reproduce**: run with `--workers=1` (passes) and `--workers=4 --repeat-each=3` (fails).
2. **Find the shared resource**: same user, same cart, same order, same file, same server session.
3. **Read the evidence**: traces of the failed tests; check whether two workers acted on the same
   record at the same time.
4. **Fix the cause, not the symptom**: give each worker its own resource, lease shared ones, or mark
   the group `serial`. Don't fix it with more retries or longer waits.

A typical case: every worker reuses one saved sign-in session. The server invalidates it when several
browser contexts use it at once, so tests fail only with more than one worker. The fix is signing in
**per worker**, giving each its own server session.

**In this framework.** `npm run stability_check` reproduces parallel and repeated runs in one command.

**Follow-ups.** How do you stop it coming back? (Run CI with the same worker count as local stability
runs; run new tests with `--repeat-each` before merging.)

### 7. How do you handle login, including 2FA, without slowing every test?

**Answer.** Sign in once and reuse the session through Playwright's **storage state** (cookies and
local storage saved to a file):

- A worker-scoped fixture signs in once per worker and saves the session with
  `context.storageState({ path })`; tests use that file as `storageState` and start signed in.
- Save the session again only after a *passed* test; a failed test may leave a half-finished flow.
- For 2FA: ask for a test-environment bypass first. If security won't allow it, read the code from a
  test mailbox through its API, sign in once (one worker at a time, under a file lock), tick
  "Remember this device", and reuse the saved session between runs.

**In this framework.** README → "Adding a new test or a new site" → *A site with a login* describes
the fixture to add. The practice site needs no login.

**Follow-ups.** How do you test the login page itself? (Separate tests that start without stored
state.) Where do credentials live? (Environment variables or CI credentials, never in files.)

---

## Test data management

### 8. What is your test data management strategy?

**Answer.** Separate data by how it is used:

| Kind of data | Where it lives | Example |
|---|---|---|
| Static expectations: labels, messages, options | JSON per area, `testdata/<area>/`, with `testdata/<area>/<env>/` only for values that differ | The sign-up error messages |
| Data picked at run time | Read from the application during the test | A row found by paging through a table |
| Data the test creates | Created by the test, unique names, cleaned up afterwards | A new user `auto_<timestamp>` |
| Records that must exist | Seeded through the API or database before the run | A user with a specific role |

Principles: tests own their data or lease it; nothing depends on another test having run first;
an environment overrides only the data that differs; data is imported as JSON and typed from the file itself, so a renamed field fails
the typecheck instead of at run time.

**In this framework.** `import td from '../../testdata/practice/<file>.json'` in each spec, `testdata/practice/` (one
file per spec); `PracticeTablesPage.findOrder()` finds its row at run time instead of assuming a page.

**Follow-ups.** How do you create data fast? (Through the API or a database seed, not the UI.) How
do you clean up? (Fixture tear-down, keyed by the ids the set-up returned.)

### 9. *Scenario:* parallel tests fight over the same shared accounts

**Answer.** When there are only a few accounts of a kind, use a **pool with leases**. A worker leases
an account by creating a lock file named after it, holding the worker's process id. The file is
created atomically (it fails if the file already exists), so two workers can never take the same
account. The worker keeps the lease for its lifetime and releases it in an auto fixture when it ends.
Other workers pick from the accounts nobody holds.

Alternatives, by preference: create a fresh account per test through the API (best isolation);
reserve one account per worker index (`workerInfo.parallelIndex`); run that group of tests serially.

**In this framework.** Not needed for the practice site (no accounts); it would be a small util plus
an auto worker fixture in `fixtures/`.

**Follow-ups.** How do you handle a lease left behind by a killed run? (The lease holds the owner's
process id; if that process is no longer running, the next worker takes the lease over.) What if
every account is leased? (The test can't proceed safely: skip it with a clear reason, or add accounts
to the pool.)

---

## End-to-end testing

### 10. How do you make end-to-end UI tests reliable?

**Answer.**

- **Stable locators**: test ids and ids agreed with developers, then roles and labels (`getByRole`).
  Avoid CSS paths and positions in lists.
- **Waiting on state, not time**: web-first assertions (`await expect(locator).toBeVisible()`) retry
  until the timeout. No `waitForTimeout`.
- **Independent tests**: each one sets up its own state; no order dependencies across files.
- **Hard checks by default**; soft checks (`expect.soft`) only for several independent values checked
  together, so one run reports every wrong value.
- **Short journeys**: set up through the API, use the UI only for what is under test.

**Real locator lessons** from building the practice tests, good examples in an interview:

| What happened | Lesson |
|---|---|
| `innerText()` returned `NAME` for a header written `Name` | `innerText` is *rendered* text and CSS `text-transform` changes it; compare data with `textContent` |
| A sort button's accessible name was `Score ↕` | Icons drawn by CSS become part of the accessible name; match the start, `/^Score\b/` |
| `th` filtered with `has: <locator rooted at #leaderboard>` found nothing | `has` searches *inside* the element, so the inner locator must be relative |
| Browser dialogs block the page | Register the dialog handler *before* the click that opens it |

**In this framework.** Locators in the page objects in `pages/practice/` (ids and `data-testid`, then
roles), web-first assertions in the specs, no `waitForTimeout` anywhere.

**Follow-ups.** What if developers won't add test ids? (Use role and label locators, and agree the
ids as part of the definition of done.)

### 11. How do you deal with flaky tests?

**Answer.** Treat flakiness as a defect with an owner:

1. **Detect**: a test that passes on retry is flagged as flaky in the report; track the rate per test.
2. **Diagnose** with the trace from the failed attempt (kept with `trace: 'retain-on-failure'`):
   timing, data collision, environment, or a real intermittent product bug.
3. **Fix** the cause: wait on the right state, isolate data, mock an unstable third party.
4. **Quarantine** if a fix will take time: tag it and run it in a separate job so the main pipeline
   stays trusted, with a ticket and a deadline.

Retries are a safety net, not a fix: here `retries` is 1 on CI and 0 locally, so flakiness is visible
during development.

**Stability gate for new tests**: before merging, run the new spec in every browser, in parallel,
several times, with retries off:

```bash
npm run stability_check
# = npx playwright test tests/practice --project=chromium --project=firefox --project=webkit \
#     --workers=3 --repeat-each=3 --retries=0
```

Then run once with `--retries=3`: tests marked **flaky** are the ones a retry would have hidden. The
practice tests passed 30 of 30 runs this way in Chromium and WebKit. Firefox didn't start in the
restricted (sandboxed) shell used, which shows a second skill: telling an environment failure from a
test failure (it hung at browser launch, before any test code ran).

**In this framework.** `playwright.config.ts` (`retries`, `trace`, `video`, `screenshot`); README →
"Checking stability".

**Follow-ups.** How do you prove a fix? (`--repeat-each=20` on the test, with the same worker count
as CI.)

### 12. *Scenario:* a UI suite takes 40 minutes. Make it faster

**Answer.** Measure first: find the slowest tests and steps in the report. Then, in order of impact:

1. **Skip repeated set-up**: reuse signed-in sessions per worker; create users and data through the
   API instead of the UI.
2. **Push checks down**: business rules, validation and calculations can be API tests, so UI tests
   keep only the journey.
3. **Parallelise**: more workers if the environment can take it; shard across CI machines.
4. **Remove fixed waits** and long timeouts.
5. **Split by tag**: `@smoke` on every pull request, `@regression` nightly.

**In this framework.** Tags and scripts in `package.json` (`practice_smoke_test`); the `GREP` and
`TEST_PATH` parameters in both pipelines; the `api` fixture for set-up.

**Follow-ups.** How do you stop it growing back? (A time budget per suite in CI, and review new UI
tests for whether they belong at API level.)

---

## API testing

### 13. How is your API layer designed, and when do you test at API level instead of UI?

**Answer.**

- The `api` fixture *is* Playwright's `APIRequestContext`, with `baseURL`, a bearer token and a 15 s
  timeout already set. No wrapper: `api.get('posts/1')`, `api.post('posts', { data })`. Every request
  and response is in the trace.
- To call the site as the signed-in browser user, use `page.request`, which shares the page's cookies.
- API-only specs import a fixture file that starts no browser, and run once in the `api-db` project.
- When an API grows to many endpoints, group repeated paths in a small helper per resource; with
  four tests, inline calls are clearer.

Test at API level when the logic lives on the server (rules, calculations, validation, permissions):
it is 10 to 100 times faster and more stable. Keep UI tests for what the user sees and does.

**In this framework.** `fixtures/api.fixture.ts`, `tests/api/PostsApiTest.spec.ts`.

**Follow-ups.** Why not Axios or REST Assured? (Playwright's client shares cookies with the browser,
appears in the same report and trace, and adds no dependency.)

### 14. How do you validate API responses beyond the status code?

**Answer.** Check in layers:

1. **Status code and headers**: e.g. `content-type: application/json`.
2. **Contract**: the shape of the body; validate it against a JSON schema (with a library such as
   Ajv or Zod) so a renamed or missing field fails clearly.
3. **Business values**: totals, statuses, calculated fields.
4. **Negative and security cases**: no token, an expired token, a user without the role, invalid
   input. Expect 401/403/400, never 500, and no internal details (stack traces, internal URLs) in
   the body.
5. **Performance budget**: response time under a threshold for key endpoints.

**In this framework.** `tests/api/PostsApiTest.spec.ts` checks status, content type, body values
(`toMatchObject`), a created id (`expect.any(Number)`), and a 404 for an unknown id. Each test checks
the status before reading the body. Full JSON schema validation is the next step to add.

**Follow-ups.** What is contract testing? (Consumer and provider agree a contract, e.g. with Pact, so
breaking changes fail in the provider's pipeline before deployment.)

### 15. *Scenario:* combine UI and API in one test

**Answer.** Two patterns:

- **API for set-up, UI for the check**: create the data through the API, then verify in the UI that
  the user sees it. Faster and more stable than clicking through set-up screens.
- **UI for the action, API for the check**: complete a flow in the UI, then call the endpoint to check
  what was saved, including fields the UI doesn't show.

With `page.request`, API calls run as the same signed-in user, with no extra token handling.

```ts
test('Item added by API shows in the list', async ({ page }) =>
{
  const res = await page.request.post('/api/items', { data: { name: 'Auto item' } }); // illustrative endpoint
  expect(res.status()).toBe(201);
  // ... open the list page through its page class and check the item is shown
});
```

**Follow-ups.** How do you clean up what the API created? (Delete it in fixture tear-down, keyed by
the id from the response.)

---

## Database testing

### 16. How is database validation built into the framework?

**Answer.**

- `SqlServerClient` wraps the `mssql` driver with three methods: `query` (all rows), `queryOne`
  (first row), `scalar` (first value).
- **One connection pool per worker**, opened on the first query and closed at worker end.
  Connecting per query would be slow; one pool shared by all workers isn't possible across processes.
- **Parameterised queries only** (`@orderNo` with `{ orderNo }`): no SQL injection, correct types, and
  quotes in data don't break queries.
- **Read-only login** (`db_datareader`): validation must never change data.
- **Skips when not configured**, with a reason in the report, so the suite still runs where there is
  no database access.
- Connection settings come from config and `DB_*` variables, like everything else.

**In this framework.** `db/SqlServerClient.ts`, `fixtures/db.fixture.ts`, and
`tests/db/SqlServerTest.spec.ts`, which uses system views so it runs against any server.

**Follow-ups.** What should you check in the database rather than the UI? (Stored values the UI
doesn't show, audit fields, status transitions, data written by background jobs.) When should you
*not* test through the database? (When an API exposes the same data: the schema is an internal
detail and changes more often.)

### 17. *Scenario:* the UI shows the order, but the database check fails

**Answer.** First find out which of these it is:

1. **Timing**: the order is written asynchronously (queue, background job). Poll instead of reading
   once:

   ```ts
   await expect.poll(
     () => db.scalar<string>('SELECT Status FROM dbo.Orders WHERE OrderNumber = @no', { no }),
     { timeout: 30_000, intervals: [1_000, 2_000, 5_000] },
   ).toBe('Submitted');
   ```

2. **Wrong database or environment**: check `DB_NAME` and the server match the environment the UI
   used (`SELECT DB_NAME()`).
3. **Wrong query**: a join, a different key (order number vs internal id), or trailing spaces.
4. **Caching or read replica**: the UI reads from a cache, or the database login reads from a replica
   that lags behind.
5. **A real defect**: the UI shows data that was never saved. That is exactly what this check is for.

**Follow-ups.** How do you avoid timing failures by design? (Wait on a business signal: the
confirmation number, or a status endpoint, before querying.)

---

## CI/CD and reporting

### 18. How is the suite integrated into CI/CD?

**Answer.** Two pipelines run the same steps:

- **GitHub Actions** on every push and pull request, nightly, and on demand with inputs for
  environment, browser (or all), path, tag, repeat-each and retries.
- **Jenkins** inside the official Playwright Docker image pinned to the locked Playwright version (no
  browser installs on agents), with the same parameters, optional per-environment credentials and
  JUnit trends. Test failures mark the build *unstable* rather than *failed*, so "tests found
  problems" is not confused with "the pipeline is broken".

The steps: `npm ci` from the lockfile; `npm run typecheck` (a broken import fails in seconds, not
mid-run); install the browsers; run the tests; publish the HTML report and JUnit, even when
tests fail.

At senior level, also explain the *strategy*: smoke tests gate each pull request; regression runs
nightly; failures on the main branch block releases; flaky tests are quarantined so the pipeline
stays trusted.

**In this framework.** `.github/workflows/PlayWright.yml`; `Jenkinsfile` and `docs/Jenkins_Setup_Guide.md`;
`forbidOnly` in `playwright.config.ts` stops a stray `test.only` reaching CI.

**Follow-ups.** Why run Jenkins builds in a Docker image? (Every build gets the same browsers and
system libraries, and upgrading Playwright is a one-line image change.) How would you scale it?
(Matrix over browsers; `--shard` across jobs; merge blob reports.) How do you test a pull request's
own build? (Deploy a preview environment and pass its URL as `BASE_URL`.)

### 19. How do you report results and triage failures?

**Answer.**

- **Reports**: Playwright HTML (with traces, video and screenshots of failures), JUnit for CI trends,
  and an optional summary email with the counts and a link to the run. History stays in CI (artifacts
  per run), so the framework keeps no report archive of its own.
- **Readable tests**: one behaviour per test, titled with an ID and the expected outcome
  (`FORMS-TC01 Submitting an empty form shows a required error for every field`), and locators named
  for what they are (`forms.signUpButton`), so the report and a failure read without opening the code.
- **Triage**: sort each failure into *product defect*, *test defect*, *environment* or *data*, then
  route it: product defects to a ticket linked to the test (tag tests with the story or defect key),
  test defects to the automation backlog, environment issues to the platform team.
- **Metrics** for stakeholders: pass rate, flaky rate, duration trend, defects found by automation.

**In this framework.** `reporter` in `playwright.config.ts`; `utils/sendExecutionEmail.ts`.

**Follow-ups.** How do you know which stories are covered? (Tag each test with its story key and
report coverage by tag.)

---

## Strategy and leadership

### 20. *Scenario:* you inherit 600 slow, flaky UI tests. What is your plan?

**Answer.** This question tests leadership, so structure the answer as phases with measurable goals:

1. **Measure (weeks 1–2)**: pass rate, flaky rate per test, duration, and which tests have ever found
   a defect. Without numbers, priorities are opinions.
2. **Restore trust (weeks 2–4)**: quarantine the flakiest tests; fix the top causes, which are
   usually shared data, shared sessions and fixed waits; set retries to 0 locally.
3. **Reshape the pyramid (months 2–3)**: move business-rule checks to API tests and stored-data
   checks to database tests; keep UI tests for critical journeys; delete duplicates.
4. **Speed up**: API set-up, per-worker sessions, sharding; target a pull request smoke run under
   10 minutes.
5. **Make it last**: review checklist for new tests (right layer, own data, no fixed waits, tagged);
   typecheck and a stability gate in CI; developers run smoke tests before merging; one owner per area.

Then name what you would add to *this* framework next: JSON schema validation in the API layer,
sharding in CI, a lint step, and visual comparison for key pages.

**Follow-ups.** How do you get developers to own tests? (Fast, trusted feedback in their pull
requests; tests that are easy to read and extend; pairing on the first few.) How do you use AI in
the workflow? (Claude in Chrome explores the real application, Claude Code generates tests to the
framework's standards, Playwright verifies them with the stability gate, and a person approves the
scenarios before any code is written and reviews the result. The practice tests were made this way:
`docs/Claude_Chrome_Test_Generation_Guide.md`.) What are the risks? (Tests that assert what the page
*does* instead of what it *should* do; locators that are too clever; assertions weakened to pass.
Hence approval of scenarios first, a rule never to loosen an assertion, and human review.)

---

## Preparing your own answers

- Practise explaining the architecture in **2 minutes**, then in **10**.
- For every scenario, use the shape: **situation → what I checked → what I found → what I changed →
  the measurable result**.
- Prepare one real example each of: a parallel-run defect, a flaky test you fixed, a production bug
  automation caught, and a time you deleted or moved tests to a lower layer.
