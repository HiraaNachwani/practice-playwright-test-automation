import { Locator, test, expect } from '@playwright/test';
import { BasePage } from '../BasePage';

export type DialogInfo = { type: string; message: string; defaultValue: string };

/** Practice site: Alerts & Dialogs (/practice/alerts) */
export class PracticeAlertsPage extends BasePage
{
  readonly alertButton = this.page.locator('#alert-button');
  readonly alertResult = this.page.getByTestId('alert-result');
  readonly confirmButton = this.page.locator('#confirm-button');
  readonly confirmResult = this.page.getByTestId('confirm-result');
  readonly promptButton = this.page.locator('#prompt-button');
  readonly promptResult = this.page.getByTestId('prompt-result');
  readonly delayedAlertButton = this.page.locator('#delayed-alert-button');
  readonly delayedAlertResult = this.page.getByTestId('delayed-alert-result');
  readonly readTermsButton = this.page.locator('#terms-button');
  readonly termsDialog = this.page.getByRole('dialog', { name: 'Terms of use' });
  readonly termsResult = this.page.getByTestId('dialog-result');

  /**
   * Clicks a button that opens a browser dialog (alert, confirm, prompt), answers it, and returns its
   * type and message. The handler is registered BEFORE the click: a dialog blocks the page until it is
   * answered. It also covers dialogs that open later (the delayed alert), with no fixed wait.
   */
  async clickAndAnswerDialog(button: Locator, answer: 'accept' | 'dismiss', promptText?: string): Promise<DialogInfo>
  {
    return test.step(`Click and ${answer} the dialog`, async () =>
    {
      const answered = new Promise<DialogInfo>(resolve =>
      {
        this.page.once('dialog', async dialog =>
        {
          const info = { type: dialog.type(), message: dialog.message(), defaultValue: dialog.defaultValue() };
          if (answer === 'accept') await dialog.accept(promptText);
          else await dialog.dismiss();
          resolve(info);
        });
      });
      await button.click();
      return answered;
    });
  }

  /** Opens the in-page "Terms of use" dialog, accepts it, and checks it closed */
  async acceptTerms()
  {
    await this.readTermsButton.click();
    await expect(this.termsDialog).toBeVisible();
    await this.termsDialog.getByRole('button', { name: 'Accept' }).click();
    await expect(this.termsDialog).toBeHidden();
  }
}
