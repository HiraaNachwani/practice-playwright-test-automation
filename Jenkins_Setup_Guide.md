# Running the Suite on Jenkins

How to set up a Jenkins job for this repository with the `Jenkinsfile` at its root. The job runs the
whole suite: the **practice-site UI tests** (`tests/practice`), the **API example** (`tests/api`,
against the public JSONPlaceholder API) and the **DB example** (`tests/db`, skipped until a SQL Server
is configured). None of it needs accounts or credentials, because every dependency is public.

## Contents

1. [What the pipeline does](#what-the-pipeline-does)
2. [Prerequisites](#prerequisites)
3. [Step 1: Add credentials](#step-1-add-credentials)
4. [Step 2: Create the job](#step-2-create-the-job)
5. [Step 3: First build](#step-3-first-build)
6. [Running builds](#running-builds)
7. [Triggers](#triggers)
8. [Reports](#reports)
9. [Optional settings and secrets](#optional-settings-and-secrets)
10. [Troubleshooting](#troubleshooting)

---

## What the pipeline does

| Stage | What happens |
|---|---|
| Agent | Starts the official Playwright Docker image `mcr.microsoft.com/playwright:v1.59.1-noble`, which already has Chromium, Firefox, WebKit and their system libraries |
| Install | `npm ci` from the public npm registry |
| Type check | `npm run typecheck`: a broken import or renamed field fails here, in seconds |
| Test | `npx playwright test` with the build parameters (environment, browser, path, tag, workers, repeats, retries) |
| Post | Publishes JUnit test results, the Playwright HTML report and Allure; archives reports, traces, screenshots and videos |

A test failure marks the build **unstable** (yellow) and the reports are still published. A build
that could not run the tests at all (install, typecheck or configuration error) is **failed** (red).

---

## Prerequisites

| Item | Notes |
|---|---|
| Jenkins (current LTS) | |
| A Linux agent with **Docker** | The Jenkins user on the agent must be able to run `docker`. The image works on amd64 and arm64 |
| Plugins (required) | Pipeline, Git, GitHub Branch Source, Docker Pipeline, Credentials Binding, JUnit |
| Plugins (optional) | HTML Publisher (Playwright report link on the build page), Allure Jenkins Plugin (Allure report) |
| Allure tool (only with the Allure plugin) | Manage Jenkins → Tools → Allure Commandline → add an installation |

Missing optional plugins don't break the build: the pipeline prints a note and the reports remain in
the build artifacts.

---

## Step 1: Add credentials

The practice tests need **no credentials**. Only if the repository is private, add one so Jenkins can
check it out: Manage Jenkins → Credentials → (global) → **Add Credentials**.

| ID | Kind | Value | Needed for |
|---|---|---|---|
| `github-checkout` *(any ID)* | Username with password | GitHub username and a personal access token with `repo` (read) | Checking out a private repository |

---

## Step 2: Create the job

**Multibranch Pipeline (recommended)**, so each branch builds with its own `Jenkinsfile`:

1. New Item → name `practice-playwright-test-automation` → **Multibranch Pipeline** → OK.
2. Branch Sources → Add source → **GitHub**:
   - Credentials: `github-checkout` (if the repository is private)
   - Repository URL: `https://github.com/HiraaNachwani/practice-playwright-test-automation.git`
3. Build Configuration: Mode **by Jenkinsfile**, Script Path `Jenkinsfile`.
4. Save. Jenkins scans the repository and creates a job for `main` and one for `stage`.

**Or a single Pipeline job** for one branch: New Item → **Pipeline** → Definition *Pipeline script
from SCM* → SCM *Git* → the repository URL and credentials → Branch `*/main` → Script Path
`Jenkinsfile`.

---

## Step 3: First build

Run the job once (**Build Now**). Jenkins reads the parameters from the `Jenkinsfile` during this
first build, which runs with the defaults: the practice tests in Chromium against `stage`. From the
second build on, **Build with Parameters** shows the options below.

Expected result: 5 tests passed, with Test Results, Playwright Report and artifacts on the build page.

---

## Running builds

**Build with Parameters**:

| Parameter | Default | Meaning |
|---|---|---|
| `ENV` | `stage` | Environment: `config/<env>.json` and `testdata/<area>/<env>/` |
| `BROWSER` | `chromium` | `chromium`, `firefox`, `webkit`, or `all` for cross-browser |
| `TEST_PATH` | empty | Spec folder or files, e.g. `tests/practice`; empty runs the whole suite |
| `GREP` | empty | Tag or title filter, e.g. `@smoke` |
| `WORKERS` | `3` | Parallel workers |
| `REPEAT_EACH` | `1` | Runs of each test |
| `RETRIES` | `1` | Retries of a failed test |
| `SEND_EMAIL` | off | Execution summary email (needs the `SMTP_*` and `EMAIL_TO` credentials) |

Common runs:

| Goal | Settings |
|---|---|
| Practice tests, quick | Defaults |
| Practice smoke only | `GREP` = `@smoke` |
| **Stability check** (parallel, repeated, cross-browser) | `BROWSER` = `all`, `REPEAT_EACH` = `3`, `RETRIES` = `0` |
| One spec | `TEST_PATH` = `tests/practice/PracticeTablesTest.spec.ts` |

The stability check runs 5 tests × 3 browsers × 3 times = 45 runs, with no retries, so any flaky
test shows as a failure instead of being hidden by a retry.

---

## Triggers

| Trigger | How |
|---|---|
| Nightly | Built in: 21:00 IST on the `stage` branch (or every night for a single Pipeline job). Jenkins registers it after the first build of that branch |
| On push | In GitHub: repository Settings → Webhooks → Add webhook → Payload URL `https://<your-jenkins>/github-webhook/`, content type `application/json`, event *Just the push event*. Jenkins must be reachable from GitHub |
| By hand | Build with Parameters |

The repository also has a GitHub Actions workflow (`.github/workflows/PlayWright.yml`). Both run on
push unless you disable one: in GitHub, Actions → the workflow → **Disable workflow**.

---

## Reports

| Report | Where on the build page | Notes |
|---|---|---|
| Test Results | **Test Result** link and the trend chart on the job page | From `junit-results/results.xml` |
| Playwright report | **Playwright Report** link (HTML Publisher) | See the note below |
| Allure | **Allure Report** link (Allure plugin) | History across builds |
| Artifacts | **Build Artifacts** | `playwright-report/`, `test-results/` (screenshots, videos, traces of failures), `allure-results/` |

**Playwright report shows a blank page?** Jenkins' default security policy blocks the JavaScript
the report needs. Either download `playwright-report/` from the artifacts and open it with
`npx playwright show-report playwright-report`, or ask your Jenkins admin whether relaxing the
Content Security Policy for published reports is acceptable (it is a security trade-off).

**Debugging a failure:** download the `trace.zip` of the failed test from `test-results/` and open it
with `npx playwright show-trace trace.zip`, or drop it on https://trace.playwright.dev.

---

## Optional settings and secrets

When you add API or database tests, or want the summary email, give the pipeline the values as
**Secret text** credentials named `playwright-<ENV>-<VARIABLE>`, for each environment:

```
playwright-stage-API_TOKEN
playwright-stage-DB_PASSWORD
playwright-qa-API_TOKEN
...
```

The variable names are the ones in `.env.example` (`BASE_URL`, `API_BASE_URL`, `API_TOKEN`, `DB_*`,
`SMTP_*`, `EMAIL_FROM`, `EMAIL_TO`). They are all optional: the pipeline uses the ones that exist, lists
the missing ones in the console, and falls back to `config/<env>.json` for those.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `npm ci` fails | The lockfile and `package.json` disagree, or the agent can't reach the npm registry | Run `npm install` locally and commit the lockfile; check the agent's network or proxy |
| `docker: not found` or permission denied | The agent has no Docker, or the Jenkins user can't use it | Install Docker on the agent; add the Jenkins user to the `docker` group |
| `Executable doesn't exist ... ms-playwright` | The image version differs from `@playwright/test` in `package-lock.json` | When upgrading Playwright, change the image tag in the `Jenkinsfile` to the same version |
| `EACCES` writing to `/.npm` | The container user has no home directory | Already handled: the pipeline sets `HOME` to the workspace. Check it wasn't removed |
| Chromium crashes in the container | Not enough shared memory | Keep `args '--ipc=host'` in the `Jenkinsfile` |
| No parameters on Build with Parameters | The job hasn't completed a build yet | Run Build Now once |
| Nightly build doesn't start | The branch hasn't been built since the `Jenkinsfile` was added | Build the `stage` branch once |

**No Docker on the agent?** Replace the `agent { docker { ... } }` block with `agent { label 'linux' }`
on an agent that has Node.js 20 or later, and add a stage before Test that runs
`npx playwright install --with-deps chromium firefox webkit` (installing the system libraries needs
root or sudo on the agent).
