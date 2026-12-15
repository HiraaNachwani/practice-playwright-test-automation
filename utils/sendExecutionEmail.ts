import type { FullResult, Reporter, Suite, TestCase } from '@playwright/test/reporter';
import nodemailer from 'nodemailer';
import { currentEnv } from './envConfig';

/**
 * Emails a summary of the run (passed, failed, skipped) with a link to the CI run, where the full
 * Playwright report is stored. Off unless SEND_EMAIL=true. SMTP settings: SMTP_*, EMAIL_FROM, EMAIL_TO.
 * It counts the results itself, so its place in the reporter list does not matter.
 */
class ExecutionEmailReporter implements Reporter
{
  private suite?: Suite;

  onBegin(_config: unknown, suite: Suite): void
  {
    this.suite = suite;
  }

  async onEnd(result: FullResult): Promise<void>
  {
    if (process.env.SEND_EMAIL?.trim().toLowerCase() !== 'true')
    {
      console.log('[ExecutionEmailReporter] Execution email is off (set SEND_EMAIL=true to send it); skipping.');
      return;
    }

    const tests = this.suite?.allTests() ?? [];
    if (tests.every(t => t.results.length === 0))   // e.g. --list
    {
      console.log('[ExecutionEmailReporter] No tests were executed; skipping execution email.');
      return;
    }

    // Final outcome per test, after retries: flaky (passed on retry) counts as passed
    const count = (...outcomes: ReturnType<TestCase['outcome']>[]) => tests.filter(t => outcomes.includes(t.outcome())).length;
    const counts = { passed: count('expected', 'flaky'), failed: count('unexpected'), skipped: count('skipped') };

    try
    {
      await sendEmail(counts, result.status);
    }
    catch (error)
    {
      console.error('[ExecutionEmailReporter] Failed to send execution email:', error);
    }
  }
}

/** Link to this run in CI, where the report is stored: GitHub Actions, Jenkins, or none locally */
function runUrl(): string | undefined
{
  const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID, BUILD_URL } = process.env;
  if (GITHUB_SERVER_URL && GITHUB_REPOSITORY && GITHUB_RUN_ID) return `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`;
  return BUILD_URL || undefined;
}

async function sendEmail(counts: { passed: number; failed: number; skipped: number }, status: FullResult['status']): Promise<void>
{
  const env = currentEnv();
  const total = counts.passed + counts.failed + counts.skipped;
  const ok = status === 'passed';
  const url = runUrl();
  const cell = 'padding:8px 16px;border:1px solid #E3E8EF;font-family:Arial,sans-serif;font-size:14px;';
  const row = (label: string, value: number, color: string) =>
    `<tr><td style="${cell}">${label}</td><td style="${cell}text-align:right;font-weight:bold;color:${color};">${value}</td></tr>`;

  const html = `
    <div style="font-family:Arial,sans-serif;color:#334155;">
      <h2 style="color:#0B2340;margin:0 0 12px;">Playwright run on ${env}: ${ok ? 'passed' : 'failed'}</h2>
      <table cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
        ${row('Passed', counts.passed, '#15803D')}
        ${row('Failed', counts.failed, '#DC2626')}
        ${row('Skipped', counts.skipped, '#64748B')}
        ${row('Total', total, '#0B2340')}
      </table>
      <p style="margin-top:16px;">${url
        ? `Full report, with traces of failures: <a href="${url}">${url}</a>`
        : 'Full report: playwright-report/index.html on the machine that ran the tests.'}</p>
    </div>`;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? 'smtp.sendgrid.net',
    port: Number(process.env.SMTP_PORT ?? 587),   // 587 (STARTTLS) is allowed almost everywhere; 465 is often blocked
    secure: false,
    auth: { user: process.env.SMTP_USER ?? 'apikey', pass: process.env.SMTP_PASSWORD ?? '' },
  });

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM ?? '"QA Automation" <noreply@example.com>',
    to: process.env.EMAIL_TO ?? '',
    subject: `${ok ? '✅' : '❌'} Playwright: ${counts.passed}/${total} passed on ${env}`,
    html,
  });

  // SMTP can accept a message and still drop a suppressed address, so log each recipient's outcome
  console.log(`[ExecutionEmailReporter] Email sent: accepted ${info.accepted.join(', ') || 'none'}`);
  if (info.rejected.length > 0) console.warn(`[ExecutionEmailReporter] Rejected recipients: ${info.rejected.join(', ')}`);
}

export default ExecutionEmailReporter;
