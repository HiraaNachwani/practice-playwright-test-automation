import { FrameLocator, Locator, Page, test, expect } from '@playwright/test';
import { BasePage } from '../BasePage';

/** Practice site: Frames & Windows (/practice/frames-windows) */
export class PracticeFramesWindowsPage extends BasePage
{
  // Simple iframe
  readonly frmSimple: FrameLocator;
  readonly txtFrameMessage: Locator;
  readonly btnFrameSend: Locator;
  readonly lblFrameResult: Locator;

  // Nested iframes: outer frame -> inner frame
  readonly frmInner: FrameLocator;
  readonly btnInner: Locator;
  readonly lblInnerResult: Locator;

  // New tab and popup window
  readonly lnkNewTab: Locator;
  readonly btnOpenPopup: Locator;
  readonly lblPopupResult: Locator;

  constructor(page: Page)
  {
    super(page);
    this.frmSimple = page.frameLocator('#simple-frame');
    this.txtFrameMessage = this.frmSimple.locator('#frame-message');
    this.btnFrameSend = this.frmSimple.locator('#frame-send');
    this.lblFrameResult = this.frmSimple.getByTestId('frame-result');

    this.frmInner = page.frameLocator('#outer-frame').frameLocator('iframe[title="Inner frame"]');
    this.btnInner = this.frmInner.locator('#inner-button');
    this.lblInnerResult = this.frmInner.getByTestId('inner-result');

    this.lnkNewTab = page.locator('#new-tab-link');
    this.btnOpenPopup = page.locator('#popup-button');
    this.lblPopupResult = page.getByTestId('popup-result');
  }

  async sendMessageInFrame(message: string)
  {
    await this.txtFrameMessage.fill(message);
    await this.btnFrameSend.click();
  }

  async verifyFrameResult(expected: string)
  {
    await expect.soft(this.lblFrameResult, 'Iframe result').toHaveText(expected);
  }

  async clickInnerFrameButton()
  {
    await this.btnInner.click();
  }

  async verifyInnerFrameResult(expected: string)
  {
    await expect.soft(this.lblInnerResult, 'Inner frame result').toHaveText(expected);
  }

  /** Clicks the link that opens a new tab and returns that tab, loaded */
  async openNewTab(): Promise<Page>
  {
    return test.step('Open new tab', async () =>
    {
      const newTabEvent = this.page.context().waitForEvent('page');
      await this.lnkNewTab.click();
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
      await this.btnOpenPopup.click();
      const popup = await popupEvent;
      await popup.waitForLoadState();
      return popup;
    });
  }

  /** Checks the heading of another tab or window */
  async verifyWindowHeading(window: Page, expected: string, windowName: string)
  {
    await expect.soft(window.getByRole('heading', { level: 1 }), `${windowName} heading`).toHaveText(expected);
  }

  async verifyWindowUrl(window: Page, expectedPath: string, windowName: string)
  {
    await expect.soft(window, `${windowName} URL`)
      .toHaveURL(new RegExp(`${expectedPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
  }

  async verifyPopupResult(expected: string)
  {
    await expect.soft(this.lblPopupResult, 'Popup result').toHaveText(expected);
  }

  async bringToFront()
  {
    await this.page.bringToFront();
  }
}
