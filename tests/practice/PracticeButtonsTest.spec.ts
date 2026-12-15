import { test, expect } from '../../fixtures/base.fixture';
import td from '../../testdata/practice/practiceButtonsTestData.json';

/*
 * Practice site, buttons and mouse actions: https://hiraanachwani.com/practice/buttons. No sign-in, nothing stored.
 * Run: npx playwright test tests/practice/PracticeButtonsTest.spec.ts --project=chromium
 */

test.describe('Buttons page', { tag: ['@practice', '@regression'] }, () =>
{
  test.beforeEach(async ({ practiceButtonsPage: buttons }) =>
  {
    await buttons.open(td.path);
  });

  test('BUTTONS-TC01 The click counter counts each click and resets to zero', async ({ practiceButtonsPage: buttons }) =>
  {
    await buttons.clickTimes(td.clicks);
    await expect(buttons.clickResult).toHaveText(td.clickResult);

    await buttons.resetButton.click();
    await expect(buttons.clickResult).toHaveText(td.resetResult);
  });

  test('BUTTONS-TC02 Double-clicking the button is detected', async ({ practiceButtonsPage: buttons }) =>
  {
    await buttons.doubleClickButton.dblclick();

    await expect(buttons.doubleClickResult).toHaveText(td.doubleClickResult);
  });

  test('BUTTONS-TC03 Right-clicking opens a menu, and the chosen item is shown', async ({ practiceButtonsPage: buttons }) =>
  {
    await buttons.chooseFromContextMenu(td.contextItem);

    await expect(buttons.contextResult).toHaveText(td.contextResult);
  });

  test('BUTTONS-TC04 Hovering opens a menu, and the chosen item is shown', async ({ practiceButtonsPage: buttons }) =>
  {
    await buttons.chooseFromHoverMenu(td.hoverItem);

    await expect(buttons.hoverResult).toHaveText(td.hoverResult);
  });

  test('BUTTONS-TC05 Hovering the Save button shows its tooltip', async ({ practiceButtonsPage: buttons }) =>
  {
    await buttons.saveButton.hover();

    await expect(buttons.tooltip).toHaveText(td.saveTooltip);
  });

  test('BUTTONS-TC06 Pressing a key shows which key was pressed', async ({ practiceButtonsPage: buttons }) =>
  {
    await buttons.keyInput.press(td.key);

    await expect(buttons.keyResult).toHaveText(td.keyResult);
  });

  test('BUTTONS-TC07 Continue unlocks after ticking the checkbox, and notifications can be switched on', async ({ practiceButtonsPage: buttons }) =>
  {
    await expect(buttons.statesResult).toHaveText(td.statesBefore);
    await expect(buttons.continueButton).toBeDisabled();
    await expect(buttons.notificationsToggle).toHaveAttribute('aria-pressed', 'false');

    await buttons.acceptCheckbox.check();
    await expect(buttons.continueButton).toBeEnabled();
    await buttons.continueButton.click();
    await buttons.notificationsToggle.click();

    await expect(buttons.notificationsToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(buttons.statesResult).toHaveText(td.statesAfter);
  });
});
