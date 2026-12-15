import { test } from '../../fixtures/base.fixture';
import { getTestData } from '../../utils/envConfig';

/*
 * =====================================================================================================
 * Practice site — Buttons & Mouse Actions
 * Page: https://hiraanachwani.com/practice/buttons. No sign-in, nothing stored.
 * =====================================================================================================
 *
 * HOW TO RUN
 *   ENV=qa npx playwright test tests/practice/PracticeButtonsTest.spec.ts --project=chromium
 *
 * COVERAGE
 *   S1  Click counter counts each click and resets
 *   S1  Double-click
 *   S1  Right-click opens the custom context menu; choosing an item closes it
 *   S1  Hover menu items are hidden until hover; tooltip shows on hover
 *   S1  Keyboard key is reported
 *   S1  Continue is disabled until the checkbox is ticked; toggle button reports aria-pressed
 */

type ButtonsTestData = {
  path: string;
  clicks: number;
  clickResult: string;
  resetResult: string;
  doubleClickResult: string;
  contextItem: string;
  contextResult: string;
  hoverItem: string;
  hoverResult: string;
  saveTooltip: string;
  key: string;
  keyResult: string;
  statesBefore: string;
  statesAfter: string;
};

const td = getTestData<ButtonsTestData>('practice', 'practiceButtonsTestData');
const TAGS = { tag: ['@practice', '@regression'] };

test.describe('Practice: Buttons & Mouse Actions', () =>
{
  test('S1 Mouse and keyboard actions update the page as expected', TAGS, async ({ pom }) =>
  {
    const buttons = pom.practiceButtonsPage;
    await buttons.open(td.path);

    await test.step('Click counter', async () =>
    {
      await buttons.clickTimes(td.clicks);
      await buttons.verifyClickResult(td.clickResult);
      await buttons.resetClicks();
      await buttons.verifyClickResult(td.resetResult);
    });

    await test.step('Double-click', async () =>
    {
      await buttons.doubleClickButton();
      await buttons.verifyDoubleClickResult(td.doubleClickResult);
    });

    await test.step('Right-click context menu', async () =>
    {
      await buttons.chooseFromContextMenu(td.contextItem);
      await buttons.verifyContextResult(td.contextResult);
    });

    await test.step('Hover menu and tooltip', async () =>
    {
      await buttons.chooseFromHoverMenu(td.hoverItem);
      await buttons.verifyHoverResult(td.hoverResult);
      await buttons.verifySaveTooltip(td.saveTooltip);
    });

    await test.step('Keyboard key', async () =>
    {
      await buttons.pressKey(td.key);
      await buttons.verifyKeyResult(td.keyResult);
    });

    await test.step('Button states', async () =>
    {
      await buttons.verifyStatesResult(td.statesBefore);
      await buttons.verifyContinueDisabled();
      await buttons.verifyNotificationsPressed(false);
      await buttons.acceptAndContinue();
      await buttons.toggleNotifications();
      await buttons.verifyNotificationsPressed(true);
      await buttons.verifyStatesResult(td.statesAfter);
    });
  });
});
