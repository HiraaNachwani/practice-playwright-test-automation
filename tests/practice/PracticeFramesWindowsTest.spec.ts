import { test } from '../../fixtures/base.fixture';
import { getTestData } from '../../utils/envConfig';

/*
 * =====================================================================================================
 * Practice site — Frames & Windows
 * Page: https://hiraanachwani.com/practice/frames-windows. No sign-in, nothing stored.
 * =====================================================================================================
 *
 * HOW TO RUN
 *   ENV=qa npx playwright test tests/practice/PracticeFramesWindowsTest.spec.ts --project=chromium
 *
 * COVERAGE
 *   S1  Type and send inside an iframe
 *   S1  Click inside a nested iframe (outer -> inner)
 *   S1  Link opens a new tab with the expected page
 *   S1  Popup window opens and closes; the main page reports both
 */

type FramesWindowsTestData = {
  path: string;
  frameMessage: string;
  frameResult: string;
  innerResult: string;
  newTab: { path: string; heading: string };
  popup: { path: string; heading: string; openResult: string; closedResult: string };
};

const td = getTestData<FramesWindowsTestData>('practice', 'practiceFramesWindowsTestData');
const TAGS = { tag: ['@practice', '@regression'] };

test.describe('Practice: Frames & Windows', () =>
{
  test('S1 Iframes, nested iframes, a new tab and a popup window are handled', TAGS, async ({ pom }) =>
  {
    const frames = pom.practiceFramesWindowsPage;
    await frames.open(td.path);

    await test.step('Iframe', async () =>
    {
      await frames.sendMessageInFrame(td.frameMessage);
      await frames.verifyFrameResult(td.frameResult);
    });

    await test.step('Nested iframes', async () =>
    {
      await frames.clickInnerFrameButton();
      await frames.verifyInnerFrameResult(td.innerResult);
    });

    await test.step('New tab', async () =>
    {
      const newTab = await frames.openNewTab();
      await frames.verifyWindowUrl(newTab, td.newTab.path, 'New tab');
      await frames.verifyWindowHeading(newTab, td.newTab.heading, 'New tab');
      await newTab.close();
      await frames.bringToFront();
    });

    await test.step('Popup window', async () =>
    {
      const popup = await frames.openPopup();
      await frames.verifyWindowUrl(popup, td.popup.path, 'Popup');
      await frames.verifyWindowHeading(popup, td.popup.heading, 'Popup');
      await frames.verifyPopupResult(td.popup.openResult);
      await popup.close();
      await frames.verifyPopupResult(td.popup.closedResult);
    });
  });
});
