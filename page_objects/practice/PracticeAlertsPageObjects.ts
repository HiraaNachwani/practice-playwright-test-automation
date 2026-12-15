import { Locator, Page } from '@playwright/test';

/** Practice site: Alerts & Dialogs (/practice/alerts) */
export class PracticeAlertsPageObjects
{
  page: Page;
  btnShowAlert: Locator;
  lblAlertResult: Locator;
  btnConfirm: Locator;
  lblConfirmResult: Locator;
  btnPrompt: Locator;
  lblPromptResult: Locator;
  btnDelayedAlert: Locator;
  lblDelayedAlertResult: Locator;
  btnReadTerms: Locator;
  dlgTerms: Locator;
  btnTermsAccept: Locator;
  lblTermsResult: Locator;

  constructor(page: Page)
  {
    this.page = page;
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
}
