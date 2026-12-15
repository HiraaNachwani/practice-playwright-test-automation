import { BasePage } from '../BasePage';

/** Practice site: Inputs & Forms (/practice/forms), "Form validation" section */
export class PracticeFormsPage extends BasePage
{
  readonly username = this.page.locator('#signup-username');
  readonly email = this.page.locator('#signup-email');
  readonly acceptTermsCheckbox = this.page.locator('#signup-terms');
  readonly signUpButton = this.page.locator('#signup-form').getByRole('button', { name: 'Sign up' });
  readonly errors = this.page.getByTestId('signup-errors').locator('li');
  readonly result = this.page.getByTestId('signup-result');

  async fillSignUp(username: string, email: string)
  {
    await this.username.fill(username);
    await this.email.fill(email);
  }
}
