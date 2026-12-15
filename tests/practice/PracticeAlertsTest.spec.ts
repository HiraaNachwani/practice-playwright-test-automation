import { test } from '../../fixtures/base.fixture';
import { getTestData } from '../../utils/envConfig';

/*
 * =====================================================================================================
 * Practice site — Alerts & Dialogs
 * Page: https://hiraanachwani.com/practice/alerts. No sign-in, nothing stored.
 * Browser dialogs are answered by a handler registered before the click (PracticeAlertsPage).
 * =====================================================================================================
 *
 * HOW TO RUN
 *   ENV=qa npx playwright test tests/practice/PracticeAlertsTest.spec.ts --project=chromium
 *
 * COVERAGE
 *   S1  Alert: message read and accepted
 *   S1  Confirm: OK and Cancel each reported
 *   S1  Prompt: default value read, name entered; cancel reported
 *   S1  Delayed alert (2 s) handled without a fixed wait
 *   S1  In-page modal dialog accepted and closed
 */

type AlertsTestData = {
  path: string;
  alert: { message: string; result: string };
  confirm: { message: string; okResult: string; cancelResult: string };
  prompt: { message: string; defaultValue: string; name: string; result: string; cancelResult: string };
  delayedAlert: { message: string; result: string };
  termsResult: string;
};

const td = getTestData<AlertsTestData>('practice', 'practiceAlertsTestData');
const TAGS = { tag: ['@practice', '@regression'] };

test.describe('Practice: Alerts & Dialogs', () =>
{
  test('S1 Browser dialogs and the modal dialog are handled', TAGS, async ({ pom }) =>
  {
    const alerts = pom.practiceAlertsPage;
    await alerts.open(td.path);

    await test.step('Alert', async () =>
    {
      const dialog = await alerts.showAlert();
      await alerts.verifyDialog(dialog, 'alert', td.alert.message);
      await alerts.verifyAlertResult(td.alert.result);
    });

    await test.step('Confirm: OK, then Cancel', async () =>
    {
      const ok = await alerts.answerConfirm('accept');
      await alerts.verifyDialog(ok, 'confirm', td.confirm.message);
      await alerts.verifyConfirmResult(td.confirm.okResult);
      await alerts.answerConfirm('dismiss');
      await alerts.verifyConfirmResult(td.confirm.cancelResult);
    });

    await test.step('Prompt: enter a name, then cancel', async () =>
    {
      const prompt = await alerts.answerPrompt(td.prompt.name);
      await alerts.verifyDialog(prompt, 'prompt', td.prompt.message);
      await alerts.softEquals(prompt.defaultValue, td.prompt.defaultValue, 'Prompt default value');
      await alerts.verifyPromptResult(td.prompt.result);
      await alerts.cancelPrompt();
      await alerts.verifyPromptResult(td.prompt.cancelResult);
    });

    await test.step('Delayed alert', async () =>
    {
      const delayed = await alerts.showDelayedAlert();
      await alerts.verifyDialog(delayed, 'alert', td.delayedAlert.message);
      await alerts.verifyDelayedAlertResult(td.delayedAlert.result);
    });

    await test.step('Modal dialog', async () =>
    {
      await alerts.acceptTermsInModal();
      await alerts.verifyTermsResult(td.termsResult);
    });
  });
});
