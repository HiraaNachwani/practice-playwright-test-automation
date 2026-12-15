// Jenkins pipeline for the Playwright + TypeScript suite. Setup steps: Jenkins_Setup_Guide.md
//
// It runs the whole suite by default (practice UI, API example, DB example) and needs no credentials:
// every dependency is public, and the DB example skips until a database is configured.
//
// Optional settings and secrets are "Secret text" credentials named playwright-<ENV>-<VARIABLE>,
// e.g. playwright-qa-API_TOKEN. Any that do not exist are skipped, and the value falls back to
// config/<env>.json, so add only what the selected tests need.

/** Variables read from optional credentials (same names as .env.example) */
def optionalVariables()
{
  return [
    'BASE_URL', 'API_BASE_URL', 'API_TOKEN',
    'DB_SERVER', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'DB_ENCRYPT', 'DB_TRUST_SERVER_CERTIFICATE',
    'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'EMAIL_FROM', 'EMAIL_TO',
  ]
}

/** [bindings for the credentials that exist, names of those that do not] */
def optionalCredentials(String envName, List<String> names)
{
  def bindings = []
  def missing = []
  for (String name : names)
  {
    def binding = string(credentialsId: "playwright-${envName}-${name}", variable: name)
    try
    {
      withCredentials([binding]) { }   // fails when the credential does not exist
      bindings << binding
    }
    catch (Exception ignored)
    {
      missing << name
    }
  }
  return [bindings, missing]
}

pipeline {
  agent {
    docker {
      // Official Playwright image with browsers and system libraries. Its version must match
      // @playwright/test in package-lock.json (1.59.1), or the browsers will not fit.
      image 'mcr.microsoft.com/playwright:v1.59.1-noble'
      args '--ipc=host'   // recommended by Playwright: Chromium needs more shared memory than Docker's default
    }
  }

  parameters {
    choice(name: 'ENV', choices: ['stage', 'qa'], description: 'Environment: config/<env>.json and testdata/<area>/<env>/')
    choice(name: 'BROWSER', choices: ['chromium', 'firefox', 'webkit', 'all'], description: 'Browser, or all three')
    string(name: 'TEST_PATH', defaultValue: '', description: 'Spec folder or file(s), e.g. tests/practice. Empty runs the whole suite (practice, API, DB)')
    string(name: 'GREP', defaultValue: '', description: 'Tag or title filter, e.g. @smoke. Empty runs all')
    string(name: 'WORKERS', defaultValue: '3', description: 'Parallel workers')
    string(name: 'REPEAT_EACH', defaultValue: '1', description: 'Runs of each test. Stability check: 3 with RETRIES 0 and BROWSER all')
    string(name: 'RETRIES', defaultValue: '1', description: 'Retries of a failed test. 0 shows flakiness instead of hiding it')
    booleanParam(name: 'SEND_EMAIL', defaultValue: false, description: 'Send the execution summary email (needs SMTP_* and EMAIL_TO credentials)')
  }

  triggers {
    // Nightly at 21:00 IST: on the stage branch in a multibranch job, or always in a single-branch job
    cron((env.BRANCH_NAME == null || env.BRANCH_NAME == 'stage') ? 'TZ=Asia/Kolkata\n0 21 * * *' : '')
  }

  options {
    timeout(time: 180, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '30'))
    disableConcurrentBuilds()
  }

  environment {
    CI = 'true'
    // The container runs as the Jenkins user, which has no home directory: keep npm's cache in the workspace
    HOME = "${env.WORKSPACE}"
    npm_config_cache = "${env.WORKSPACE}/.npm"
  }

  stages {
    stage('Install') {
      steps {
        sh 'npm ci'
      }
    }

    stage('Type check') {
      steps {
        sh 'npm run typecheck'
      }
    }

    stage('Test') {
      steps {
        script {
          def creds = optionalCredentials(params.ENV, optionalVariables())
          if (creds[1]) {
            echo "Optional credentials not set for ${params.ENV} (config/${params.ENV}.json is used): ${creds[1].join(', ')}"
          }

          def status = 0
          withCredentials(creds[0]) {
            // Parameters reach the shell as environment variables, never pasted into the script text
            withEnv([
              "ENV=${params.ENV}",
              "BROWSER_CHOICE=${params.BROWSER}",
              "TEST_PATH=${params.TEST_PATH}",
              "GREP=${params.GREP}",
              "WORKERS=${params.WORKERS}",
              "REPEAT_EACH=${params.REPEAT_EACH}",
              "RETRIES=${params.RETRIES}",
              "SEND_EMAIL=${params.SEND_EMAIL}",
            ]) {
              status = sh(returnStatus: true, script: '''
                set -eu
                if [ "$BROWSER_CHOICE" = "all" ]; then
                  set -- --project=chromium --project=firefox --project=webkit
                else
                  set -- --project="$BROWSER_CHOICE"
                fi
                if [ -n "$GREP" ]; then
                  set -- "$@" --grep="$GREP"
                fi
                set -- "$@" --workers="$WORKERS" --repeat-each="$REPEAT_EACH" --retries="$RETRIES"

                echo "Environment: $ENV | Browser: $BROWSER_CHOICE | Tests: ${TEST_PATH:-all} | Grep: ${GREP:-none}"
                echo "Workers: $WORKERS | Repeat each: $REPEAT_EACH | Retries: $RETRIES"
                # TEST_PATH is unquoted on purpose: it may hold several paths, or none (whole suite)
                npx playwright test $TEST_PATH "$@"
              ''')
            }
          }

          if (status != 0) {
            if (fileExists('junit-results/results.xml')) {
              unstable("Playwright reported failing tests (exit code ${status}): see Test Results and the Playwright report")
            } else {
              error("Playwright did not run (exit code ${status}): see the console log")
            }
          }
        }
      }
    }
  }

  post {
    always {
      junit testResults: 'junit-results/results.xml', allowEmptyResults: true
      archiveArtifacts artifacts: 'playwright-report/**, test-results/**, allure-results/**', allowEmptyArchive: true
      script {
        // Optional plugins: when one is missing the reports are still in the build artifacts
        try {
          publishHTML(target: [
            reportName: 'Playwright Report', reportDir: 'playwright-report', reportFiles: 'index.html',
            keepAll: true, alwaysLinkToLastBuild: true, allowMissing: true,
          ])
        } catch (NoSuchMethodError ignored) {
          echo 'HTML Publisher plugin not installed: open playwright-report/index.html from the build artifacts.'
        }
        try {
          allure(results: [[path: 'allure-results']])
        } catch (NoSuchMethodError ignored) {
          echo 'Allure plugin not installed: allure-results are in the build artifacts.'
        }
      }
    }
  }
}
