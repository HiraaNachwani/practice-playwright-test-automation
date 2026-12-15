import { Locator, Page } from '@playwright/test';

/** Practice site: Buttons & Mouse Actions (/practice/buttons) */
export class PracticeButtonsPageObjects
{
  page: Page;

  // Click and double-click
  btnClickMe: Locator;
  btnClickReset: Locator;
  lblClickResult: Locator;
  btnDoubleClickMe: Locator;
  lblDoubleClickResult: Locator;

  // Right-click (context menu)
  divContextArea: Locator;
  mnuContext: Locator;
  lblContextResult: Locator;

  // Hover menu and tooltip
  btnAccountMenu: Locator;
  lblHoverResult: Locator;
  btnSave: Locator;
  lblSaveTooltip: Locator;

  // Keyboard
  txtKeyInput: Locator;
  lblKeyResult: Locator;

  // Button states
  chkAccept: Locator;
  btnContinue: Locator;
  btnNotificationsToggle: Locator;
  lblStatesResult: Locator;

  constructor(page: Page)
  {
    this.page = page;
    this.btnClickMe = page.locator('#click-button');
    this.btnClickReset = page.locator('#click-reset');
    this.lblClickResult = page.getByTestId('click-result');
    this.btnDoubleClickMe = page.locator('#double-click-button');
    this.lblDoubleClickResult = page.getByTestId('double-click-result');

    this.divContextArea = page.getByTestId('context-area');
    this.mnuContext = page.getByRole('menu', { name: 'File actions' });
    this.lblContextResult = page.getByTestId('context-result');

    this.btnAccountMenu = page.getByTestId('hover-menu').getByRole('button', { name: 'Account' });
    this.lblHoverResult = page.getByTestId('hover-result');
    this.btnSave = page.getByRole('button', { name: 'Save', exact: true });
    this.lblSaveTooltip = page.getByRole('tooltip');

    this.txtKeyInput = page.locator('#key-input');
    this.lblKeyResult = page.getByTestId('key-result');

    this.chkAccept = page.locator('#accept-checkbox');
    this.btnContinue = page.locator('#continue-button');
    this.btnNotificationsToggle = page.locator('#notifications-toggle');
    this.lblStatesResult = page.getByTestId('states-result');
  }

  contextMenuItem(name: string): Locator
  {
    return this.mnuContext.getByRole('menuitem', { name, exact: true });
  }

  hoverMenuItem(name: string): Locator
  {
    return this.page.getByTestId('hover-menu').getByRole('button', { name, exact: true });
  }
}
