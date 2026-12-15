import { Locator, Page, test } from '@playwright/test';
import { BasePage } from '../BasePage';

/** Practice site: Frames & Windows (/practice/frames-windows) */
export class PracticeFramesWindowsPage extends BasePage
{
  // Simple iframe
  private readonly simpleFrame = this.page.frameLocator('#simple-frame');
  readonly frameMessage = this.simpleFrame.locator('#frame-message');
  readonly frameSendButton = this.simpleFrame.locator('#frame-send');
  readonly frameResult = this.simpleFrame.getByTestId('frame-result');

  // Nested iframes: outer frame -> inner frame
  private readonly innerFrame = this.page.frameLocator('#outer-frame').frameLocator('iframe[title="Inner frame"]');
  readonly innerButton = this.innerFrame.locator('#inner-button');
  readonly innerResult = this.innerFrame.getByTestId('inner-result');

  // New tab and popup window
  readonly newTabLink = this.page.locator('#new-tab-link');
  readonly popupButton = this.page.locator('#popup-button');
  readonly popupResult = this.page.getByTestId('popup-result');

  /** The main heading of another tab or window */
  heading(window: Page): Locator
  {
    return window.getByRole('heading', { level: 1 });
  }

  async sendMessageInFrame(message: string)
  {
    await this.frameMessage.fill(message);
    await this.frameSendButton.click();
  }

  /** Clicks the link that opens a new tab and returns that tab, loaded */
  async openNewTab(): Promise<Page>
  {
    return test.step('Open new tab', async () =>
    {
      const newTabEvent = this.page.context().waitForEvent('page');
      await this.newTabLink.click();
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
      await this.popupButton.click();
      const popup = await popupEvent;
      await popup.waitForLoadState();
      return popup;
    });
  }
}
