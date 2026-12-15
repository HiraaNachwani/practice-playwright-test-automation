# Guide for AI agents working in this repository

Playwright + TypeScript framework. The UI suite tests the public practice site
https://hiraanachwani.com/practice/ (five scenarios in `tests/practice`). `tests/api` is an API
example (JSONPlaceholder, endpoint class `api/posts/PostsApi.ts`) and `tests/db` a SQL Server example
that skips until `DB_*` is set. Copy these patterns for new tests. Read `README.md` for the full picture.

## Structure

```
config/<env>.json                 baseURL, apiBaseURL, db, sharePoint (no secrets); env vars override
testdata/<area>/<env>/<file>.json test data, loaded with getTestData<Type>('<area>', '<file>')
fixtures/base.fixture.ts          test with pom + config + api + db; also exports expect
fixtures/api.fixture.ts           api only (no browser)
fixtures/db.fixture.ts            db only (no browser; skips when the database is not configured)
page_objects/<area>/              locators only
page_actions/<area>/<Name>Page/   actions and checks; classes extend utils/assertions.utils.ts
page_action_manager/              PageActionManager: every page, exposed to tests as pom
tests/<area>/<Name>Test.spec.ts   specs
```

## Rules for new tests

1. **Locators** go in `page_objects/<area>/<Name>PageObjects.ts`. Prefer ids and `data-testid`, then
   `getByRole` / `getByLabel`. No CSS paths or list positions. A locator inside a `has:` filter must
   be relative to the element it filters.
2. **Actions and checks** go in `page_actions/<area>/<Name>Page/<Name>Page.ts`, extending
   `AssertionUtils` and using its steps (`click`, `setText`, `hover`, `rightClick`, `check`,
   `softText`, `softTexts`, `hardVisible`, ...) so every action is a named report step.
3. **Register** the page in `PageActionManager` and use it as `pom.<name>Page`.
4. **Test data** in `testdata/<area>/qa/` and `testdata/<area>/stage/`, typed in the spec. No
   credentials in files: read them from environment variables through `utils/envConfig.ts`.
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
