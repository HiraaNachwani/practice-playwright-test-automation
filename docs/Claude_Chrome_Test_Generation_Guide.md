# Generating UI Tests with Claude in Chrome

How to set up Claude Code with Claude in Chrome, and a reusable prompt that turns **a login page and
test credentials** into end-to-end tests written to this framework's standards, checked for stability
in parallel, repeatedly and in every browser.

The five practice tests (`tests/practice/`) were made with this workflow.

## Contents

1. [How the workflow works](#how-the-workflow-works)
2. [Set up Claude in Chrome](#set-up-claude-in-chrome)
3. [Before you start](#before-you-start)
4. [The prompt](#the-prompt)
5. [What Claude does with it](#what-claude-does-with-it)
6. [Reviewing the result](#reviewing-the-result)
7. [Lessons learned](#lessons-learned)

---

## How the workflow works

| Phase | Who | Tool | Output |
|---|---|---|---|
| 1. Explore | Claude | Claude in Chrome (your real Chrome browser) | Map of pages, elements, messages and behaviour |
| 2. Propose | Claude, then **you approve** | Chat | List of business scenarios to automate |
| 3. Generate | Claude | Claude Code (files in this repo) | Page objects, test data, fixture, specs with the assertions |
| 4. Verify | Claude | Playwright | Typecheck, then a parallel, repeated, cross-browser run |
| 5. Heal | Claude | Playwright traces and error context | Fixed locators and waits; real defects reported, not hidden |
| 6. Report | Claude, then **you review** | Chat, README | Results, open issues, commit message |

Claude in Chrome is for **exploring**: it sees the real page, including what a page shows only after
an action. Playwright is for **running**: the generated tests never depend on Claude or Chrome.

---

## Set up Claude in Chrome

1. **Install Google Chrome** if it is not installed.
2. **Install the Claude extension** ("Claude in Chrome") from the Chrome Web Store, pin it to the
   toolbar, and sign in with your Claude account. A paid Claude plan is required.
3. **Update Claude Code** to a recent version: `claude update`.
4. **Connect Claude Code to Chrome.** Start Claude Code in this repository with Chrome enabled:

   ```bash
   cd practice-playwright-test-automation
   claude --chrome
   ```

   Or, in a running session, type `/chrome` to see the connection status and turn it on.
5. **Allow the site.** The first time Claude opens your application, the extension asks for
   permission for that site. Allow only the sites you are testing.
6. **Check it works.** Ask Claude: *"Open https://hiraanachwani.com/practice/ in Chrome and list the
   topics on the page."* Claude opens its own tab and answers from the page.

Claude works in its own tab group and does not touch your other tabs. Claude never approves its own
permission prompts; you do.

---

## Before you start

Prepare these before sending the prompt:

| Item | Why | Example |
|---|---|---|
| A **test or staging** environment | Claude signs in only to test environments you name (`staging.`, `qa.`, `test.`, `localhost`). On a production site it asks you to sign in yourself in the Chrome tab | `https://staging.myshop.example/login` |
| A **test account** | Never your personal account or a real customer's | `qa.buyer@myshop.example` |
| Credentials in **`.env`**, not in code | Tests read them from environment variables; nothing secret is committed | `MYSHOP_USERNAME`, `MYSHOP_PASSWORD` |
| An **area name** for the code | Folder and class names | `myshop` |
| Optional: the **business flows** that matter most | Focuses the scenarios | "search, add to cart, checkout with saved address" |
| Optional: a **Jira story** or test-case sheet | Acceptance criteria to cover | `PROJ-123` |

Install the project once: `npm ci` and `npx playwright install` (see `README.md`).

---

## The prompt

Copy it, replace the values in `<angle brackets>`, and send it to Claude Code (started with
`--chrome`). Lines marked *optional* can be deleted.

```text
Use Claude in Chrome to explore our application and automate end-to-end business scenarios in this
repository, following the framework's existing standards exactly.

APPLICATION
- Login page: <https://staging.myshop.example/login>
- Test account: username from env var <MYSHOP_USERNAME>, password from env var <MYSHOP_PASSWORD>
  (values are in .env; this is a test environment and a test account)
- Area name for the code: <myshop>
- Optional: focus on these flows: <search, add to cart, checkout>
- Optional: acceptance criteria: <Jira key or pasted criteria>

PHASE 1 - EXPLORE (Claude in Chrome)
- Open the login page in a new tab, sign in with the test account, and map the main business flows
  reachable after sign-in.
- For each page record: stable locators (prefer data-testid / id, then role + accessible name),
  exact visible texts, validation and success messages, and what changes after each action.
- Do not click anything that opens a native alert/confirm/prompt in Chrome, and do not submit
  anything irreversible (real orders, payments, deletes of shared data). Note them for Playwright.
- Close your tab when done.

PHASE 2 - PROPOSE (wait for my approval)
- Propose 5 scenarios: at least 3 end-to-end business journeys that start at login, plus negative and
  edge cases (invalid login, validation errors, empty states).
- For each: title, steps, expected results, test data, tags. Stop and wait for my approval.

PHASE 3 - GENERATE (framework standards)
- Pages (Page Object Model): pages/<area>/<Page>Page.ts - one class per page, extending
  pages/BasePage.ts, no constructor: locators as readonly fields, one line each
  (readonly signUpButton = this.page.getByRole(...)), named by what they are; methods only for
  actions that take several steps. No assertions in page classes. Add a fixture for each page in
  fixtures/base.fixture.ts.
- Test data: testdata/<area>/<name>TestData.json, shared by qa and stage; imported by the spec
  (import td from '../../testdata/<area>/<name>TestData.json'), which types it from the file.
  No hard-coded texts or data in specs.
- Credentials: add the URL and env var names to utils/envConfig.ts, config/default.json (empty values)
  and .env.example. Never write real credentials in any file.
- Fixture: fixtures/<area>.fixture.ts extending fixtures/base.fixture.ts: override baseURL; sign in
  ONCE PER WORKER with a worker-scoped fixture that saves the browser session
  (context.storageState({ path })) to auth/<area>_worker<N>.json, and use that file as storageState,
  so tests start signed in and parallel workers never share a session.
- Specs: tests/<area>/<Name>Test.spec.ts with the short header used by existing specs (page URL, how
  to run), the page opened in test.beforeEach, one test per behaviour titled
  '<AREA>-TC<nn> <what should happen>' (IDs unique across the suite), tags ['@<area>', '@regression']
  on the describe and '@smoke' on the main journey only. Specs contain no selectors: they act through
  the page class and hold the assertions, with plain expect (expect.soft only for several independent
  values checked together).
- Waits: web-first assertions only. No waitForTimeout. Browser dialogs: register the handler before
  the click. New tabs/popups: wait for the 'page'/'popup' event before clicking.
- Each test creates or uses its own data, so tests can run in any order and in parallel.
- Add an npm script "<area>_test".

PHASE 4 - VERIFY
- npm run typecheck must pass.
- Run each new spec once in chromium.
- Stability check, retries OFF:
  npx playwright test tests/<area> --project=chromium --project=firefox --project=webkit
    --workers=3 --repeat-each=3 --retries=0
- Then run once with --retries=3 and report any test the report marks flaky.

PHASE 5 - HEAL
- Fix failures using the error context, screenshot and trace: correct locators, waits and data.
- Never weaken or delete an assertion to make a test pass. If the application is wrong, keep the
  test, mark it with test.fail() and a comment, and report it as a possible defect.
- Repeat phase 4 until the stability check passes, or explain what blocks it.

PHASE 6 - REPORT
- Summarise: scenarios automated, files added, stability results per browser (passed / failed /
  flaky), defects found, anything not automated and why.
- Update README.md (area, fixture, how to run).
- Write a commit message: a short title and 5 bullet points. Do not commit or push until I say so.
```

### Short version

For a quick start on a simple site:

```text
Using Claude in Chrome, sign in at <login URL> with the test account in env vars <USER_VAR> and
<PASSWORD_VAR>, explore the main flows, propose 5 end-to-end scenarios and wait for my approval.
Then generate them under area "<area>" following this framework's standards (one page class per
page with a page fixture, JSON test data, an area fixture
extending fixtures/base.fixture.ts with a per-worker login, tagged specs). Verify with typecheck and
npx playwright test tests/<area> --project=chromium --project=firefox --project=webkit
--workers=3 --repeat-each=3 --retries=0, fix failures without weakening assertions, and report the
results with a 5-point commit message.
```

---

## What Claude does with it

| Phase | What to expect |
|---|---|
| Explore | Claude opens a tab in its own group, signs in, reads each page's elements and texts, and tries actions to learn the results. It avoids native dialogs (they freeze the extension) and irreversible actions |
| Propose | A numbered list of scenarios with steps and expected results. **Nothing is written until you approve** |
| Generate | New files only in the standard folders, plus page fixtures in `fixtures/base.fixture.ts`, `envConfig.ts`, `config/default.json`, `.env.example`, `package.json` |
| Verify | Typecheck, a single run, then the stability run. Results are reported per browser |
| Heal | Locator and wait fixes, with the reason for each. Assertions are not loosened |
| Report | Summary, README update and a commit message. Claude commits or pushes only when you ask |

---

## Reviewing the result

Check before merging:

- [ ] Each scenario matches what you approved, and the expected results match the business rules,
      not just what the page happened to show.
- [ ] Locators use test ids, ids, or roles with names; no long CSS paths or positions.
- [ ] No `waitForTimeout`, no hard-coded texts in specs, no credentials in any file.
- [ ] Each test owns its data and passes alone, in parallel and in any order.
- [ ] The stability run passed in all three browsers with retries off.
- [ ] Any `test.fail()` has a defect ticket.

---

## Lessons learned

Problems met while generating the practice tests, and how the generated code handles them:

| Problem | Symptom | Fix |
|---|---|---|
| CSS changes how text looks | `innerText()` returned `NAME` for a header written `Name` (CSS upper case) | Read DOM text with `textContent()` / `allTextContents()` when comparing data |
| Icons in accessible names | A sort button's name was `Score ↕`, not `Score`; an exact match found nothing | Match the start of the name: `{ name: /^Score\b/ }` |
| A `has:` filter with a full locator | `th` filtered by `has: '#leaderboard' >> button` found nothing: `has` searches *inside* the element | Locate by role directly: `getByRole('columnheader', { name })` |
| Native dialogs in Chrome | An `alert()` blocks the page and the extension | Explore dialog texts without opening them; let Playwright answer them in the test |
| Soft click helper (removed) | A helper that recorded a failed click and continued made a wrong locator wait for the whole test timeout, and hid the cause behind later failures | Actions are never soft: call `locator.click()` so the test stops at the real cause |
| Cached browser builds | A newer Playwright looked for browser builds that were not downloaded | Keep `@playwright/test` at the locked version, or run `npx playwright install` |
| A browser that won't start | Firefox hung at launch inside a restricted (sandboxed) shell, before any test ran | Run that browser in a normal terminal; it is an environment issue, not a test issue |
