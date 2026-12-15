import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from '../BasePage';

/** Practice site: Buttons & Mouse Actions (/practice/buttons) */
export class PracticeButtonsPage extends BasePage
{
  // Click and double-click
  readonly btnClickMe: Locator;
  readonly btnClickReset: Locator;
  readonly lblClickResult: Locator;
  readonly btnDoubleClickMe: Locator;
  readonly lblDoubleClickResult: Locator;

  // Right-click (context menu)
  readonly divContextArea: Locator;
  readonly mnuContext: Locator;
  readonly lblContextResult: Locator;

  // Hover menu and tooltip
  readonly btnAccountMenu: Locator;
  readonly lblHoverResult: Locator;
  readonly btnSave: Locator;
  readonly lblSaveTooltip: Locator;

  // Keyboard
  readonly txtKeyInput: Locator;
  readonly lblKeyResult: Locator;

  // Button states
  readonly chkAccept: Locator;
  readonly btnContinue: Locator;
  readonly btnNotificationsToggle: Locator;
  readonly lblStatesResult: Locator;

  constructor(page: Page)
  {
    super(page);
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

  async clickTimes(times: number)
  {
    for (let i = 1; i <= times; i++) await this.btnClickMe.click();
  }

  async resetClicks()
  {
    await this.btnClickReset.click();
  }

  async verifyClickResult(expected: string)
  {
    await expect.soft(this.lblClickResult, 'Click result').toHaveText(expected);
  }

  async doubleClickButton()
  {
    await this.btnDoubleClickMe.dblclick();
  }

  async verifyDoubleClickResult(expected: string)
  {
    await expect.soft(this.lblDoubleClickResult, 'Double-click result').toHaveText(expected);
  }

  /** Right-clicks the area, checks the custom menu opened, chooses an item and checks the menu closed */
  async chooseFromContextMenu(item: string)
  {
    await this.divContextArea.click({ button: 'right' });
    await expect(this.mnuContext, 'Context menu opens').toBeVisible();
    await this.contextMenuItem(item).click();
    await expect.soft(this.mnuContext, 'Context menu closes').toBeHidden();
  }

  async verifyContextResult(expected: string)
  {
    await expect.soft(this.lblContextResult, 'Context menu result').toHaveText(expected);
  }

  /** Items are hidden until the Account button is hovered */
  async chooseFromHoverMenu(item: string)
  {
    await expect.soft(this.hoverMenuItem(item), `Hover menu item hidden before hover: ${item}`).toBeHidden();
    await this.btnAccountMenu.hover();
    await this.hoverMenuItem(item).click();
  }

  async verifyHoverResult(expected: string)
  {
    await expect.soft(this.lblHoverResult, 'Hover menu result').toHaveText(expected);
  }

  async verifySaveTooltip(expected: string)
  {
    await this.btnSave.hover();
    await expect.soft(this.lblSaveTooltip, 'Save tooltip').toHaveText(expected);
  }

  async pressKey(key: string)
  {
    await this.txtKeyInput.press(key);
  }

  async verifyKeyResult(expected: string)
  {
    await expect.soft(this.lblKeyResult, 'Key result').toHaveText(expected);
  }

  async verifyContinueDisabled()
  {
    await expect.soft(this.btnContinue, 'Continue button').toBeDisabled();
  }

  async acceptAndContinue()
  {
    await this.chkAccept.check();
    await expect.soft(this.btnContinue, 'Continue button').toBeEnabled();
    await this.btnContinue.click();
  }

  async toggleNotifications()
  {
    await this.btnNotificationsToggle.click();
  }

  async verifyNotificationsPressed(pressed: boolean)
  {
    await expect.soft(this.btnNotificationsToggle, `Notifications toggle pressed: ${pressed}`)
      .toHaveAttribute('aria-pressed', String(pressed));
  }

  async verifyStatesResult(expected: string)
  {
    await expect.soft(this.lblStatesResult, 'Button states result').toHaveText(expected);
  }
}
