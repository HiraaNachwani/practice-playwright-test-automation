import { expect } from '@playwright/test';
import { BasePage } from '../BasePage';

/** Practice site: Buttons & Mouse Actions (/practice/buttons) */
export class PracticeButtonsPage extends BasePage
{
  // Click and double-click
  readonly clickMeButton = this.page.locator('#click-button');
  readonly resetButton = this.page.locator('#click-reset');
  readonly clickResult = this.page.getByTestId('click-result');
  readonly doubleClickButton = this.page.locator('#double-click-button');
  readonly doubleClickResult = this.page.getByTestId('double-click-result');

  // Right-click (context menu)
  readonly contextArea = this.page.getByTestId('context-area');
  readonly contextMenu = this.page.getByRole('menu', { name: 'File actions' });
  readonly contextResult = this.page.getByTestId('context-result');

  // Hover menu and tooltip
  readonly hoverMenu = this.page.getByTestId('hover-menu');
  readonly accountMenuButton = this.hoverMenu.getByRole('button', { name: 'Account' });
  readonly hoverResult = this.page.getByTestId('hover-result');
  readonly saveButton = this.page.getByRole('button', { name: 'Save', exact: true });
  readonly tooltip = this.page.getByRole('tooltip');

  // Keyboard
  readonly keyInput = this.page.locator('#key-input');
  readonly keyResult = this.page.getByTestId('key-result');

  // Button states
  readonly acceptCheckbox = this.page.locator('#accept-checkbox');
  readonly continueButton = this.page.locator('#continue-button');
  readonly notificationsToggle = this.page.locator('#notifications-toggle');
  readonly statesResult = this.page.getByTestId('states-result');

  async clickTimes(times: number)
  {
    for (let i = 0; i < times; i++) await this.clickMeButton.click();
  }

  /** Right-clicks the area, checks the custom menu opened, chooses an item and checks the menu closed */
  async chooseFromContextMenu(item: string)
  {
    await this.contextArea.click({ button: 'right' });
    await expect(this.contextMenu).toBeVisible();
    await this.contextMenu.getByRole('menuitem', { name: item, exact: true }).click();
    await expect(this.contextMenu).toBeHidden();
  }

  /** Menu items are hidden until the Account button is hovered */
  async chooseFromHoverMenu(item: string)
  {
    const menuItem = this.hoverMenu.getByRole('button', { name: item, exact: true });
    await expect(menuItem).toBeHidden();
    await this.accountMenuButton.hover();
    await menuItem.click();
  }
}
