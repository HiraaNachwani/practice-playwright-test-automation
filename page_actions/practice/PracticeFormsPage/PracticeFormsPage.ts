import { Page, test } from '@playwright/test';
import { PracticeFormsPageObjects } from '../../../page_objects/practice/PracticeFormsPageObjects';
import { AssertionUtils } from '../../../utils/assertions.utils';

export class PracticeFormsPage extends AssertionUtils
{
  private page: Page;
  private objects: PracticeFormsPageObjects;

  constructor(page: Page)
  {
    super();
    this.page = page;
    this.objects = new PracticeFormsPageObjects(page);
  }

  async open(path: string)
  {
    await test.step(`Open : ${path}`, async () =>
    {
      await this.page.goto(path);
    });
  }

  async fillSignUp(username: string, email: string)
  {
    await this.setText(this.objects.txtSignUpUsername, username, 'Sign-up Username');
    await this.setText(this.objects.txtSignUpEmail, email, 'Sign-up Email');
  }

  async acceptTerms()
  {
    await this.check(this.objects.chkSignUpTerms, 'Sign-up Accept Terms');
  }

  async submitSignUp()
  {
    await this.click(this.objects.btnSignUp, 'Sign up Button');
  }

  async verifySignUpErrors(expected: string[])
  {
    await this.softTexts(this.objects.lstSignUpErrors, expected, 'Sign-up Errors');
  }

  async verifySignUpResult(expected: string)
  {
    await this.softText(this.objects.lblSignUpResult, expected, 'Sign-up Result');
  }
}
