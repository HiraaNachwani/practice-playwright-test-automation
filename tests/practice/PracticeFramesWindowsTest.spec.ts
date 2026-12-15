import { test, expect } from '../../fixtures/base.fixture';
import td from '../../testdata/practice/practiceFramesWindowsTestData.json';

/*
 * Practice site, frames and windows: https://hiraanachwani.com/practice/frames-windows. No sign-in, nothing stored.
 * Run: npx playwright test tests/practice/PracticeFramesWindowsTest.spec.ts --project=chromium
 */

test.describe('Frames and windows page', { tag: ['@practice', '@regression'] }, () =>
{
  test.beforeEach(async ({ practiceFramesWindowsPage: frames }) =>
  {
    await frames.open(td.path);
  });

  test('FRAMES-TC01 A message typed inside an iframe is sent', async ({ practiceFramesWindowsPage: frames }) =>
  {
    await frames.sendMessageInFrame(td.frameMessage);

    await expect(frames.frameResult).toHaveText(td.frameResult);
  });

  test('FRAMES-TC02 A button inside an iframe within an iframe can be clicked', async ({ practiceFramesWindowsPage: frames }) =>
  {
    await frames.innerButton.click();

    await expect(frames.innerResult).toHaveText(td.innerResult);
  });

  test('FRAMES-TC03 A link opens the expected page in a new tab', async ({ practiceFramesWindowsPage: frames }) =>
  {
    const newTab = await frames.openNewTab();

    await expect(newTab).toHaveURL(td.newTab.path);
    await expect(frames.heading(newTab)).toHaveText(td.newTab.heading);
  });

  test('FRAMES-TC04 A popup window opens and closes, and the page reports both', async ({ practiceFramesWindowsPage: frames }) =>
  {
    const popup = await frames.openPopup();
    await expect(popup).toHaveURL(td.popup.path);
    await expect(frames.heading(popup)).toHaveText(td.popup.heading);
    await expect(frames.popupResult).toHaveText(td.popup.openResult);

    await popup.close();
    await expect(frames.popupResult).toHaveText(td.popup.closedResult);
  });
});
