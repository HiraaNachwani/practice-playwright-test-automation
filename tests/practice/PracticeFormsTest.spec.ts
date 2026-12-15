import { test } from '../../fixtures/base.fixture';
import td from '../../testdata/practice/practiceFormsTestData.json';

/*
 * =====================================================================================================
 * Practice site — Inputs & Forms: sign-up form validation
 * Page: https://hiraanachwani.com/practice/forms ("Form validation"). No sign-in, nothing stored.
 * =====================================================================================================
 *
 * HOW TO RUN
 *   ENV=qa npx playwright test tests/practice/PracticeFormsTest.spec.ts --project=chromium
 *
 * COVERAGE
 *   S1  Empty form -> one error per field
 *   S1  Too-short username and invalid email -> field-specific errors
 *   S1  Valid data and terms accepted -> no errors, welcome message
 */

const TAGS = { tag: ['@practice', '@regression', '@smoke'] };

test.describe('Practice: Inputs & Forms', () =>
{
  test('S1 Sign-up form validates each field and welcomes a valid user', TAGS, async ({ practiceFormsPage: forms }) =>
  {
    await forms.open(td.path);

    await test.step('Empty form shows a required error for every field', async () =>
    {
      await forms.submitSignUp();
      await forms.verifySignUpErrors(td.emptyErrors);
      await forms.verifySignUpResult('');
    });

    await test.step('Invalid username and email show field-specific errors', async () =>
    {
      await forms.fillSignUp(td.invalid.username, td.invalid.email);
      await forms.submitSignUp();
      await forms.verifySignUpErrors(td.invalidErrors);
    });

    await test.step('Valid data with terms accepted signs up', async () =>
    {
      await forms.fillSignUp(td.valid.username, td.valid.email);
      await forms.acceptTerms();
      await forms.submitSignUp();
      await forms.verifySignUpErrors([]);
      await forms.verifySignUpResult(td.welcome);
    });
  });
});
