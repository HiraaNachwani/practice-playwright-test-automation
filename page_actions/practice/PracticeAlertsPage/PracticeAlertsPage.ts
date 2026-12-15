import { Locator, Page, test } from '@playwright/test';
import { PracticeAlertsPageObjects } from '../../../page_objects/practice/PracticeAlertsPageObjects';
import { AssertionUtils } from '../../../utils/assertions.utils';

export type DialogResponse = 'accept' | 'dismiss';
export type DialogInfo = { type: string; message: string; defaultValue: string };

export class PracticeAlertsPage extends AssertionUtils
{
  private page: Page;
  private objects: PracticeAlertsPageObjects;

  constructor(page: Page)
  {
    super();
    this.page = page;
    this.objects = new PracticeAlertsPageObjects(page);
  }

  async open(path: string)
  {
    await test.step(`Open : ${path}`, async () =>
    {
      await this.page.goto(path);
    });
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

  showAlert()                         { return this.clickAndAnswerDialog(this.objects.btnShowAlert, 'Show alert', 'accept'); }
  answerConfirm(response: DialogResponse) { return this.clickAndAnswerDialog(this.objects.btnConfirm, 'Delete item', response); }
  answerPrompt(name: string)          { return this.clickAndAnswerDialog(this.objects.btnPrompt, 'Enter your name', 'accept', name); }
  cancelPrompt()                      { return this.clickAndAnswerDialog(this.objects.btnPrompt, 'Enter your name', 'dismiss'); }
  showDelayedAlert()                  { return this.clickAndAnswerDialog(this.objects.btnDelayedAlert, 'Show alert in 2 seconds', 'accept'); }

  async verifyDialog(actual: DialogInfo, type: string, message: string)
  {
    await this.softEquals(actual.type, type, `Dialog type (${message})`);
    await this.softEquals(actual.message, message, `Dialog message (${message})`);
  }

  async acceptTermsInModal()
  {
    await this.click(this.objects.btnReadTerms, 'Read the terms Button');
    await this.hardVisible(this.objects.dlgTerms, 'Terms of use Modal');
    await this.click(this.objects.btnTermsAccept, 'Terms Accept Button');
    await this.softNotVisible(this.objects.dlgTerms, 'Terms of use Modal');
  }

  async verifyAlertResult(expected: string)        { await this.softText(this.objects.lblAlertResult, expected, 'Alert Result'); }
  async verifyConfirmResult(expected: string)      { await this.softText(this.objects.lblConfirmResult, expected, 'Confirm Result'); }
  async verifyPromptResult(expected: string)       { await this.softText(this.objects.lblPromptResult, expected, 'Prompt Result'); }
  async verifyDelayedAlertResult(expected: string) { await this.softText(this.objects.lblDelayedAlertResult, expected, 'Delayed Alert Result'); }
  async verifyTermsResult(expected: string)        { await this.softText(this.objects.lblTermsResult, expected, 'Terms Result'); }
}
