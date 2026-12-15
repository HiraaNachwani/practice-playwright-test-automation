# Guide for AI agents working in this repository

Playwright + TypeScript framework. The UI suite tests the public practice site
https://hiraanachwani.com/practice/ (24 tests in `tests/practice`). `tests/api` is an API example
(JSONPlaceholder) and `tests/db` a SQL Server example that skips until `DB_*` is set. Copy these
patterns for new tests. Read `README.md` for the full picture.

## Structure

```
config/default.json               baseURL, apiBaseURL (no secrets); environment variables override
config/<env>.json                 only what differs for one environment
testdata/<area>/<file>.json       test data, imported by the spec (typed from the file)
pages/BasePage.ts                 shared by every page: page, open(path)
pages/<area>/<Name>Page.ts        one class per page: locators, plus actions that take several steps
fixtures/base.fixture.ts          one fixture per page + api + db; also exports expect
fixtures/api.fixture.ts           api: Playwright's APIRequestContext on apiBaseURL (no browser)
fixtures/db.fixture.ts            db: SQL Server client (no browser; skips when not configured)
tests/<area>/<Name>Test.spec.ts   specs
```

## Rules for new tests

1. **Locators** are `readonly` fields of the page class, one line each:
   `readonly signUpButton = this.page.locator('#signup-form').getByRole('button', { name: 'Sign up' });`.
   The class extends `BasePage` and needs no constructor. Name locators by what they are
   (`signUpButton`, `result`), with no type prefixes. Prefer ids and `data-testid`, then `getByRole` /
   `getByLabel`. No CSS paths or list positions. A locator inside a `has:` filter must be relative to
   the element it filters.
2. **Page methods** only for actions that take several steps or need care (`fillSignUp`,
   `clickAndAnswerDialog`, `findOrder`). A single click or fill is written in the spec on the locator.
   Page classes hold no `verify…` methods: **assertions belong in the spec**. Specs hold **no selectors**:
   every element is reached through the page class (a field, or a method such as `taskRow(task)`).
3. **Add a fixture** for the page in `fixtures/base.fixture.ts` and use it in specs as
   `async ({ <name>Page }) =>`.
4. **Test data** in `testdata/<area>/<file>.json`, imported by the spec
   (`import td from '../../testdata/<area>/<file>.json'`); no hand-written type for it. No credentials
   in files: read them from environment variables through `utils/envConfig.ts`.
5. **Specs** import `test` and `expect` from `fixtures/base.fixture.ts` (or the api/db fixture for
   non-UI specs), open the page in `test.beforeEach` with a path relative to `baseURL`, and have **one
   test per behaviour** titled `<AREA>-TC<nn> <what should happen>`, e.g. `FORMS-TC01 Submitting an
   empty form shows a required error for every field`. IDs are unique across the suite and never reused
   or renumbered: a new test takes the next free number. Tags go on the `test.describe`
   (`['@<area>', '@regression']`); add `'@smoke'` to the main journey only. Start each spec with the
   short header used in `tests/practice` (page URL and how to run it).
6. **Assertions**: plain `expect` by default. `expect.soft` only for several independent values checked
   together. Tests must not depend on each other: they run in parallel (`fullyParallel: true`).
7. **Waiting**: web-first assertions only; never `waitForTimeout`. Register dialog handlers
   (`page.once('dialog')`) and `waitForEvent('popup' | 'page')` *before* the click that triggers them.
8. **API specs** call the `api` fixture directly (`api.get('posts/1')`, no leading slash) and check
   `res.status()` before reading the body.
9. **Never weaken an assertion** to make a test pass. If the application disagrees with the expected
   behaviour, report it.

## Verify before finishing

```bash
npm run typecheck
npx playwright test tests/<area> --project=chromium --project=firefox --project=webkit \
  --workers=3 --repeat-each=3 --retries=0
```

Every run must pass. `npm run stability_check` does the same for `tests/practice`.
