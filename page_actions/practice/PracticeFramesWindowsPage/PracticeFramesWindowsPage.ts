import { Page, test, expect } from '@playwright/test';
import { PracticeFramesWindowsPageObjects } from '../../../page_objects/practice/PracticeFramesWindowsPageObjects';
import { AssertionUtils } from '../../../utils/assertions.utils';

export class PracticeFramesWindowsPage extends AssertionUtils
{
  private page: Page;
  private objects: PracticeFramesWindowsPageObjects;

  constructor(page: Page)
  {
    super();
    this.page = page;
    this.objects = new PracticeFramesWindowsPageObjects(page);
  }

  async open(path: string)
  {
    await test.step(`Open : ${path}`, async () =>
    {
      await this.page.goto(path);
    });
  }

  async sendMessageInFrame(message: string)
  {
    await this.setText(this.objects.txtFrameMessage, message, 'Iframe Message');
    await this.click(this.objects.btnFrameSend, 'Iframe Send Button');
  }

  async verifyFrameResult(expected: string)
  {
    await this.softText(this.objects.lblFrameResult, expected, 'Iframe Result');
  }

  async clickInnerFrameButton()
  {
    await this.click(this.objects.btnInner, 'Inner Frame Button');
  }

  async verifyInnerFrameResult(expected: string)
  {
    await this.softText(this.objects.lblInnerResult, expected, 'Inner Frame Result');
  }

  /** Clicks the link that opens a new tab and returns that tab, loaded */
  async openNewTab(): Promise<Page>
  {
    return test.step('Open new tab', async () =>
    {
      const newTabEvent = this.page.context().waitForEvent('page');
      await this.objects.lnkNewTab.click();
      const newTab = await newTabEvent;
      await newTab.waitForLoadState();
      return newTab;
    });
  }

  /** Clicks the button that opens a popup window and returns the popup, loaded */
  async openPopup(): Promise<Page>
  {
    return test.step('Open popup window', async () =>
    {
      const popupEvent = this.page.waitForEvent('popup');
      await this.objects.btnOpenPopup.click();
      const popup = await popupEvent;
      await popup.waitForLoadState();
      return popup;
    });
  }

  /** Checks the heading of another tab or window */
  async verifyWindowHeading(window: Page, expected: string, windowName: string)
  {
    await this.softText(window.getByRole('heading', { level: 1 }), expected, `${windowName} Heading`);
  }

  async verifyWindowUrl(window: Page, expectedPath: string, windowName: string)
  {
    await test.step(`Verify URL of : ${windowName}`, async () =>
    {
      await expect.soft(window).toHaveURL(new RegExp(`${expectedPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
    });
  }

  async verifyPopupResult(expected: string)
  {
    await this.softText(this.objects.lblPopupResult, expected, 'Popup Result');
  }

  async bringToFront()
  {
    await this.page.bringToFront();
  }
}
