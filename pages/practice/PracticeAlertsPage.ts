import { Locator, Page, test, expect } from '@playwright/test';
import { BasePage } from '../BasePage';

export type DialogResponse = 'accept' | 'dismiss';
export type DialogInfo = { type: string; message: string; defaultValue: string };

/** Practice site: Alerts & Dialogs (/practice/alerts) */
export class PracticeAlertsPage extends BasePage
{
  readonly btnShowAlert: Locator;
  readonly lblAlertResult: Locator;
  readonly btnConfirm: Locator;
  readonly lblConfirmResult: Locator;
  readonly btnPrompt: Locator;
  readonly lblPromptResult: Locator;
  readonly btnDelayedAlert: Locator;
  readonly lblDelayedAlertResult: Locator;
  readonly btnReadTerms: Locator;
  readonly dlgTerms: Locator;
  readonly btnTermsAccept: Locator;
  readonly lblTermsResult: Locator;

  constructor(page: Page)
  {
    super(page);
    this.btnShowAlert = page.locator('#alert-button');
    this.lblAlertResult = page.getByTestId('alert-result');
    this.btnConfirm = page.locator('#confirm-button');
    this.lblConfirmResult = page.getByTestId('confirm-result');
    this.btnPrompt = page.locator('#prompt-button');
    this.lblPromptResult = page.getByTestId('prompt-result');
    this.btnDelayedAlert = page.locator('#delayed-alert-button');
    this.lblDelayedAlertResult = page.getByTestId('delayed-alert-result');
    this.btnReadTerms = page.locator('#terms-button');
    this.dlgTerms = page.getByRole('dialog', { name: 'Terms of use' });
    this.btnTermsAccept = this.dlgTerms.getByRole('button', { name: 'Accept' });
    this.lblTermsResult = page.getByTestId('dialog-result');
  }

  /**
   * Registers a one-time handler BEFORE clicking: a browser dialog (alert, confirm, prompt) blocks the page
   * until it is answered. Resolves with the dialog's type and message once it has been answered, so it also
   * covers dialogs that open later (the delayed alert).
   */
  private async clickAndAnswerDialog(button: Locator, buttonName: string, response: DialogResponse, promptText?: string): Promise<DialogInfo>
  {
    return test.step(`Click : ${buttonName} and ${response} the dialog`, async () =>
    {
      const answered = new Promise<DialogInfo>(resolve =>
      {
        this.page.once('dialog', async dialog =>
        {
          const info = { type: dialog.type(), message: dialog.message(), defaultValue: dialog.defaultValue() };
          if (response === 'accept') await dialog.accept(promptText);
          else await dialog.dismiss();
          resolve(info);
        });
      });
      await button.click();
      return answered;
    });
  }

  showAlert()                         { return this.clickAndAnswerDialog(this.btnShowAlert, 'Show alert', 'accept'); }
  answerConfirm(response: DialogResponse) { return this.clickAndAnswerDialog(this.btnConfirm, 'Delete item', response); }
  answerPrompt(name: string)          { return this.clickAndAnswerDialog(this.btnPrompt, 'Enter your name', 'accept', name); }
  cancelPrompt()                      { return this.clickAndAnswerDialog(this.btnPrompt, 'Enter your name', 'dismiss'); }
  showDelayedAlert()                  { return this.clickAndAnswerDialog(this.btnDelayedAlert, 'Show alert in 2 seconds', 'accept'); }

  async verifyDialog(actual: DialogInfo, type: string, message: string)
  {
    expect.soft(actual.type, `Dialog type (${message})`).toBe(type);
    expect.soft(actual.message, `Dialog message (${message})`).toBe(message);
  }

  async acceptTermsInModal()
  {
    await this.btnReadTerms.click();
    await expect(this.dlgTerms, 'Terms of use modal opens').toBeVisible();
    await this.btnTermsAccept.click();
    await expect.soft(this.dlgTerms, 'Terms of use modal closes').toBeHidden();
  }

  async verifyAlertResult(expected: string)        { await expect.soft(this.lblAlertResult, 'Alert result').toHaveText(expected); }
  async verifyConfirmResult(expected: string)      { await expect.soft(this.lblConfirmResult, 'Confirm result').toHaveText(expected); }
  async verifyPromptResult(expected: string)       { await expect.soft(this.lblPromptResult, 'Prompt result').toHaveText(expected); }
  async verifyDelayedAlertResult(expected: string) { await expect.soft(this.lblDelayedAlertResult, 'Delayed alert result').toHaveText(expected); }
  async verifyTermsResult(expected: string)        { await expect.soft(this.lblTermsResult, 'Terms result').toHaveText(expected); }
}
