import { Locator, Page } from '@playwright/test';

/** Practice site: Inputs & Forms (/practice/forms), "Form validation" section */
export class PracticeFormsPageObjects
{
  page: Page;
  txtSignUpUsername: Locator;
  txtSignUpEmail: Locator;
  chkSignUpTerms: Locator;
  btnSignUp: Locator;
  lstSignUpErrors: Locator;
  lblSignUpResult: Locator;

  constructor(page: Page)
  {
    this.page = page;
    this.txtSignUpUsername = page.locator('#signup-username');
    this.txtSignUpEmail = page.locator('#signup-email');
    this.chkSignUpTerms = page.locator('#signup-terms');
    this.btnSignUp = page.locator('#signup-form').getByRole('button', { name: 'Sign up' });
    this.lstSignUpErrors = page.getByTestId('signup-errors').locator('li');
    this.lblSignUpResult = page.getByTestId('signup-result');
  }
}
