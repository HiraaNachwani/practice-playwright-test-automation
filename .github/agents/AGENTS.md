# Guide for AI agents working in this repository

Playwright + TypeScript framework. The UI suite tests the public practice site
https://hiraanachwani.com/practice/ (five scenarios in `tests/practice`). `tests/api` is an API
example (JSONPlaceholder, endpoint class `api/posts/PostsApi.ts`) and `tests/db` a SQL Server example
that skips until `DB_*` is set. Copy these patterns for new tests. Read `README.md` for the full picture.

## Structure

```
config/default.json               baseURL, apiBaseURL, db (no secrets); env vars override
config/<env>.json                 only what differs for one environment
testdata/<area>/<file>.json       test data, imported by the spec (typed from the file)
fixtures/base.fixture.ts          test with one fixture per page + config + api + db; also exports expect
fixtures/api.fixture.ts           api only (no browser)
fixtures/db.fixture.ts            db only (no browser; skips when the database is not configured)
pages/BasePage.ts                 shared by every page: page, open(path)
pages/<area>/<Name>Page.ts        one class per page, extends BasePage: locators, actions and checks
tests/<area>/<Name>Test.spec.ts   specs
```

## Rules for new tests

1. **Locators** are `readonly` fields of the page class in `pages/<area>/<Name>Page.ts` (which extends
   `BasePage` and calls `super(page)`), assigned in its constructor. Prefer ids and `data-testid`,
   then `getByRole` / `getByLabel`. No CSS paths or list positions. A locator inside a `has:` filter must
   be relative to the element it filters.
2. **Actions and checks** are methods of the same page class, calling Playwright directly
   (`locator.click()`, `locator.fill()`) and naming every check:
   `await expect.soft(locator, 'Sign-up result').toHaveText(expected)`. Use `expect.soft` for
   checks that may continue and plain `expect` when the next step depends on it.
3. **Add a fixture** for the page in `fixtures/base.fixture.ts` and use it in specs as `async ({ <name>Page }) =>`.
4. **Test data** in `testdata/<area>/<file>.json`, imported by the spec
   (`import td from '../../testdata/<area>/<file>.json'`); no hand-written type for it. No credentials in files: read them from environment variables through `utils/envConfig.ts`.
5. **Specs** import `test` from `fixtures/base.fixture.ts` (or the api/db fixture for non-UI specs),
   open pages with paths relative to `baseURL`, use one `test.step` per business step, and are tagged
   `['@<area>', '@regression']`, plus `'@smoke'` on the main journey. Start each spec with the header
   used in `tests/practice` (purpose, HOW TO RUN, COVERAGE).
6. **Waiting**: web-first assertions only; never `waitForTimeout`. Register dialog handlers
   (`page.once('dialog')`) and `waitForEvent('popup' | 'page')` *before* the click that triggers them.
7. **Never weaken an assertion** to make a test pass. If the application disagrees with the expected
   behaviour, report it.

## Verify before finishing

```bash
npm run typecheck
npx playwright test tests/<area> --project=chromium --project=firefox --project=webkit \
  --workers=3 --repeat-each=3 --retries=0
```

Every run must pass. `npm run stability_check` does the same for `tests/practice`.
