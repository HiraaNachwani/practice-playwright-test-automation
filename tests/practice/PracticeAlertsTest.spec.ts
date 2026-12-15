import { test, expect } from '../../fixtures/base.fixture';
import td from '../../testdata/practice/practiceAlertsTestData.json';

/*
 * Practice site, alerts and dialogs: https://hiraanachwani.com/practice/alerts. No sign-in, nothing stored.
 * Browser dialogs are answered by a handler set up before the click (clickAndAnswerDialog in PracticeAlertsPage).
 * Run: npx playwright test tests/practice/PracticeAlertsTest.spec.ts --project=chromium
 */

test.describe('Alerts page', { tag: ['@practice', '@regression'] }, () =>
{
  test.beforeEach(async ({ practiceAlertsPage: alerts }) =>
  {
    await alerts.open(td.path);
  });

  test('ALERTS-TC01 An alert shows its message and closes when accepted', async ({ practiceAlertsPage: alerts }) =>
  {
    const dialog = await alerts.clickAndAnswerDialog(alerts.alertButton, 'accept');

    expect(dialog).toMatchObject({ type: 'alert', message: td.alert.message });
    await expect(alerts.alertResult).toHaveText(td.alert.result);
  });

  test('ALERTS-TC02 A confirm box reports whether OK or Cancel was clicked', async ({ practiceAlertsPage: alerts }) =>
  {
    const dialog = await alerts.clickAndAnswerDialog(alerts.confirmButton, 'accept');
    expect(dialog).toMatchObject({ type: 'confirm', message: td.confirm.message });
    await expect(alerts.confirmResult).toHaveText(td.confirm.okResult);

    await alerts.clickAndAnswerDialog(alerts.confirmButton, 'dismiss');
    await expect(alerts.confirmResult).toHaveText(td.confirm.cancelResult);
  });

  test('ALERTS-TC03 A prompt greets the name entered, and reports when it is cancelled', async ({ practiceAlertsPage: alerts }) =>
  {
    const dialog = await alerts.clickAndAnswerDialog(alerts.promptButton, 'accept', td.prompt.name);
    expect(dialog).toMatchObject({ type: 'prompt', message: td.prompt.message, defaultValue: td.prompt.defaultValue });
    await expect(alerts.promptResult).toHaveText(td.prompt.result);

    await alerts.clickAndAnswerDialog(alerts.promptButton, 'dismiss');
    await expect(alerts.promptResult).toHaveText(td.prompt.cancelResult);
  });

  test('ALERTS-TC04 An alert that appears after 2 seconds is handled without a fixed wait', async ({ practiceAlertsPage: alerts }) =>
  {
    const dialog = await alerts.clickAndAnswerDialog(alerts.delayedAlertButton, 'accept');

    expect(dialog).toMatchObject({ type: 'alert', message: td.delayedAlert.message });
    await expect(alerts.delayedAlertResult).toHaveText(td.delayedAlert.result);
  });

  test('ALERTS-TC05 Accepting the terms in the pop-up dialog closes it', async ({ practiceAlertsPage: alerts }) =>
  {
    await alerts.acceptTerms();

    await expect(alerts.termsResult).toHaveText(td.termsResult);
  });
});
