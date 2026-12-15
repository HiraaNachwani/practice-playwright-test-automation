import { test, expect } from '../../fixtures/base.fixture';
import td from '../../testdata/practice/practiceFormsTestData.json';

/*
 * Practice site, sign-up form: https://hiraanachwani.com/practice/forms. No sign-in, nothing stored.
 * Run: npx playwright test tests/practice/PracticeFormsTest.spec.ts --project=chromium
 */

test.describe('Forms page', { tag: ['@practice', '@regression'] }, () =>
{
  test.beforeEach(async ({ practiceFormsPage: forms }) =>
  {
    await forms.open(td.path);
  });

  test('FORMS-TC01 Submitting an empty form shows a required error for every field', async ({ practiceFormsPage: forms }) =>
  {
    await forms.signUpButton.click();

    await expect(forms.errors).toHaveText(td.emptyErrors);
    await expect(forms.result).toHaveText('');
  });

  test('FORMS-TC02 A short username and an invalid email show field errors', async ({ practiceFormsPage: forms }) =>
  {
    await forms.fillSignUp(td.invalid.username, td.invalid.email);
    await forms.signUpButton.click();

    await expect(forms.errors).toHaveText(td.invalidErrors);
  });

  test('FORMS-TC03 Valid details with the terms accepted show a welcome message', { tag: '@smoke' }, async ({ practiceFormsPage: forms }) =>
  {
    await forms.fillSignUp(td.valid.username, td.valid.email);
    await forms.acceptTermsCheckbox.check();
    await forms.signUpButton.click();

    await expect(forms.errors).toHaveCount(0);
    await expect(forms.result).toHaveText(td.welcome);
  });
});
