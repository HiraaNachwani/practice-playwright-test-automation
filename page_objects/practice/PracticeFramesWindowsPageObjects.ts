import { FrameLocator, Locator, Page } from '@playwright/test';

/** Practice site: Frames & Windows (/practice/frames-windows) */
export class PracticeFramesWindowsPageObjects
{
  page: Page;

  // Simple iframe
  frmSimple: FrameLocator;
  txtFrameMessage: Locator;
  btnFrameSend: Locator;
  lblFrameResult: Locator;

  // Nested iframes: outer frame -> inner frame
  frmInner: FrameLocator;
  btnInner: Locator;
  lblInnerResult: Locator;

  // New tab and popup window
  lnkNewTab: Locator;
  btnOpenPopup: Locator;
  lblPopupResult: Locator;

  constructor(page: Page)
  {
    this.page = page;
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
}
