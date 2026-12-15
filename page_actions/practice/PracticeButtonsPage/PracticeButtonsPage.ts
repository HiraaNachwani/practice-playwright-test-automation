import { Page, test, expect } from '@playwright/test';
import { PracticeButtonsPageObjects } from '../../../page_objects/practice/PracticeButtonsPageObjects';
import { AssertionUtils } from '../../../utils/assertions.utils';

export class PracticeButtonsPage extends AssertionUtils
{
  private page: Page;
  private objects: PracticeButtonsPageObjects;

  constructor(page: Page)
  {
    super();
    this.page = page;
    this.objects = new PracticeButtonsPageObjects(page);
  }

  async open(path: string)
  {
    await test.step(`Open : ${path}`, async () =>
    {
      await this.page.goto(path);
    });
  }

  async clickTimes(times: number)
  {
    for (let i = 1; i <= times; i++) await this.click(this.objects.btnClickMe, `Click me (${i} of ${times})`);
  }

  async resetClicks()
  {
    await this.click(this.objects.btnClickReset, 'Reset Button');
  }

  async verifyClickResult(expected: string)
  {
    await this.softText(this.objects.lblClickResult, expected, 'Click Result');
  }

  async doubleClickButton()
  {
    await this.doubleClick(this.objects.btnDoubleClickMe, 'Double-click me');
  }

  async verifyDoubleClickResult(expected: string)
  {
    await this.softText(this.objects.lblDoubleClickResult, expected, 'Double-click Result');
  }

  /** Right-clicks the area, checks the custom menu opened, chooses an item and checks the menu closed */
  async chooseFromContextMenu(item: string)
  {
    await this.rightClick(this.objects.divContextArea, 'Context Menu Area');
    await this.hardVisible(this.objects.mnuContext, 'Context Menu');
    await this.click(this.objects.contextMenuItem(item), `Context Menu Item: ${item}`);
    await test.step('Verify Context Menu closed', async () =>
    {
      await expect.soft(this.objects.mnuContext).toBeHidden();
    });
  }

  async verifyContextResult(expected: string)
  {
    await this.softText(this.objects.lblContextResult, expected, 'Context Menu Result');
  }

  /** Items are hidden until the Account button is hovered */
  async chooseFromHoverMenu(item: string)
  {
    await this.softNotVisible(this.objects.hoverMenuItem(item), `Hover Menu Item hidden before hover: ${item}`);
    await this.hover(this.objects.btnAccountMenu, 'Account Menu');
    await this.click(this.objects.hoverMenuItem(item), `Hover Menu Item: ${item}`);
  }

  async verifyHoverResult(expected: string)
  {
    await this.softText(this.objects.lblHoverResult, expected, 'Hover Menu Result');
  }

  async verifySaveTooltip(expected: string)
  {
    await this.hover(this.objects.btnSave, 'Save Button');
    await this.softText(this.objects.lblSaveTooltip, expected, 'Save Tooltip');
  }

  async pressKey(key: string)
  {
    await test.step(`Press key : ${key}`, async () =>
    {
      await this.objects.txtKeyInput.press(key);
    });
  }

  async verifyKeyResult(expected: string)
  {
    await this.softText(this.objects.lblKeyResult, expected, 'Key Result');
  }

  async verifyContinueDisabled()
  {
    await this.verifyElementDisabled(this.objects.btnContinue, 'Continue Button');
  }

  async acceptAndContinue()
  {
    await this.check(this.objects.chkAccept, 'Accept Checkbox');
    await this.verifyElementEnabled(this.objects.btnContinue, 'Continue Button');
    await this.click(this.objects.btnContinue, 'Continue Button');
  }

  async toggleNotifications()
  {
    await this.click(this.objects.btnNotificationsToggle, 'Notifications Toggle');
  }

  async verifyNotificationsPressed(pressed: boolean)
  {
    await test.step(`Verify Notifications Toggle pressed : ${pressed}`, async () =>
    {
      await expect.soft(this.objects.btnNotificationsToggle).toHaveAttribute('aria-pressed', String(pressed));
    });
  }

  async verifyStatesResult(expected: string)
  {
    await this.softText(this.objects.lblStatesResult, expected, 'Button States Result');
  }
}
