import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from '../BasePage';

/** Practice site: Inputs & Forms (/practice/forms), "Form validation" section */
export class PracticeFormsPage extends BasePage
{
  readonly txtSignUpUsername: Locator;
  readonly txtSignUpEmail: Locator;
  readonly chkSignUpTerms: Locator;
  readonly btnSignUp: Locator;
  readonly lstSignUpErrors: Locator;
  readonly lblSignUpResult: Locator;

  constructor(page: Page)
  {
    super(page);
    this.txtSignUpUsername = page.locator('#signup-username');
    this.txtSignUpEmail = page.locator('#signup-email');
    this.chkSignUpTerms = page.locator('#signup-terms');
    this.btnSignUp = page.locator('#signup-form').getByRole('button', { name: 'Sign up' });
    this.lstSignUpErrors = page.getByTestId('signup-errors').locator('li');
    this.lblSignUpResult = page.getByTestId('signup-result');
  }

  async fillSignUp(username: string, email: string)
  {
    await this.txtSignUpUsername.fill(username);
    await this.txtSignUpEmail.fill(email);
  }

  async acceptTerms()
  {
    await this.chkSignUpTerms.check();
  }

  async submitSignUp()
  {
    await this.btnSignUp.click();
  }

  async verifySignUpErrors(expected: string[])
  {
    await expect.soft(this.lstSignUpErrors, 'Sign-up errors').toHaveText(expected);
  }

  async verifySignUpResult(expected: string)
  {
    await expect.soft(this.lblSignUpResult, 'Sign-up result').toHaveText(expected);
  }
}
