import { expect, Locator, Page, Response, test } from '@playwright/test';

export class AssertionUtils
{
  /* Text assertion that will continue even after failure and log the failure in the report */
  async softText(locator: Locator, expected: string, elementName: string, timeout?: number)
  {
    await test.step(`Verify text for : ${elementName}`, async () =>
    {
      await expect.soft(locator).toHaveText(expected, timeout !== undefined ? { timeout } : undefined);
    });
  }

  /* Hard text assertion that will stop execution if the assertion fails */
  async hardText(locator: Locator, expected: string, elementName: string)
  {
    await test.step(`Verify text for : ${elementName}`, async () =>
    {
      await expect(locator).toHaveText(expected);
    });
  }

  /* Text contains assertion that will continue even after failure and log the failure in the report */
  async softContainsText(locator: Locator, expected: string, elementName: string, timeout?: number): Promise<void>
  {
    await test.step(`Verify text contains for : ${elementName}`, async () =>
    {
      await expect.soft(locator).toContainText(expected, timeout !== undefined ? { timeout } : undefined);
    });
  }

  /* Text contains assertion that will stop execution if the assertion fails */
  async hardContainsText(locator: Locator, expected: string, elementName: string, timeout?: number): Promise<void>
  {
    await test.step(`Verify text contains for : ${elementName}`, async () =>
    {
      await expect(locator).toContainText(expected, timeout !== undefined ? { timeout } : undefined);
    });
  }

  /* Visibility assertion that will continue even after failure and log the failure in the report */
  async softVisible(locator: Locator, elementName: string, timeout?: number)
  {
    await test.step(`Verify visibility for : ${elementName}`, async () =>
    {
      await expect.soft(locator).toBeVisible(timeout !== undefined ? { timeout } : undefined);
    });
  }

  /* Hard visibility assertion that will stop execution if the assertion fails */
  async hardVisible(locator: Locator, elementName: string, timeout?: number)
  {
    await test.step(`Verify visibility of : ${elementName}`, async () =>
    {
      await expect(locator).toBeVisible(timeout !== undefined ? { timeout } : undefined);
    });
  }

  /* Attached to DOM assertion that will continue even after failure and log the failure in the report */
  async softAttachedToDOM(locator: Locator, elementName: string, timeout?: number): Promise<void>
  {
    await test.step(`Verify attachment to DOM for : ${elementName}`, async () =>
    {
      await expect.soft(locator).toBeAttached(timeout !== undefined ? { timeout } : undefined);
    });
  }

  /* Soft not-visible assertion that will continue even after failure and log the failure in the report */
  async softNotVisible(locator: Locator, elementName: string)
  {
    await test.step(`Verify not visible : ${elementName}`, async () =>
    {
      await expect.soft(locator).not.toBeVisible();
    });
  }

  /* Soft equality assertion for values — continues after failure */
  async softEquals(actual: unknown, expected: unknown, stepName: string)
  {
    await test.step(`Verify equals : ${stepName}`, async () =>
    {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (expect.soft(actual) as any).toEqual(expected);
    });
  }

  /* Soft not-equal assertion for values — continues after failure */
  async softNotEquals(actual: any, expected: any, stepName: string)
  {
    await test.step(`Verify not equals : ${stepName}`, async () =>
    {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (expect.soft(actual) as any).not.toEqual(expected);
    });
  }

  /* Soft greater-than assertion for numbers — continues after failure */
  async softGreaterThan(actual: number, expected: number, stepName: string)
  {
    await test.step(`Verify greater than : ${stepName}`, async () =>
    {
      await expect.soft(actual).toBeGreaterThan(expected);
    });
  }

  /* Soft greater-than-or-equal assertion for numbers — continues after failure */
  async softGreaterThanOrEqual(actual: number, expected: number, stepName: string)
  {
    await test.step(`Verify greater than or equal : ${stepName}`, async () =>
    {
      expect.soft(actual).toBeGreaterThanOrEqual(expected);
    });
  }

  /* Soft less-than assertion for numbers — continues after failure */
  async softLessThan(actual: number, expected: number, stepName: string)
  {
    await test.step(`Verify less than : ${stepName}`, async () =>
    {
      expect.soft(actual).toBeLessThan(expected);
    });
  }

  /* Soft regex / substring match assertion for strings — continues after failure */
  async softMatchesPattern(actual: string, pattern: RegExp, stepName: string)
  {
    await test.step(`Verify matches pattern : ${stepName}`, async () =>
    {
      expect.soft(actual).toMatch(pattern);
    });
  }

  /* Soft string contains assertion for plain values (not locators) — continues after failure */
  async softContains(actual: string, expected: string, stepName: string)
  {
    await test.step(`Verify contains : ${stepName}`, async () =>
    {
      expect.soft(actual).toContain(expected);
    });
  }

  /* Soft strict-equality (toBe) assertion for primitives and booleans — continues after failure */
  async softToBe<T>(actual: T, expected: T, stepName: string)
  {
    await test.step(`Verify is : ${stepName}`, async () =>
    {
      expect.soft(actual).toBe(expected);
    });
  }

  /* Soft click action that will continue even after failure and log the failure in the report */
  async click(locator: Locator, elementName: string)
  {
    await test.step(`Click : ${elementName}`, async () =>
    {
      try
      {
        await locator.click();
      }
      catch (error)
      {
        expect.soft(false, `Click failed for '${elementName}': ${(error as Error).message}`).toBe(true);
      }
    });
  }

  /* Hover action that will log the hover in the report */
  async hover(locator: Locator, elementName: string)
  {
    await test.step(`Hover : ${elementName}`, async () =>
    {
      await locator.hover();
    });
  }

  /* Right click action that will log the right click in the report */
  async rightClick(locator: Locator, elementName: string)
  {
    await test.step(`Right click : ${elementName}`, async () =>
    {
      await locator.click({ button: 'right' });
    });
  }

  /* Check a checkbox (no change when already checked) and log it in the report */
  async check(locator: Locator, elementName: string)
  {
    await test.step(`Check : ${elementName}`, async () =>
    {
      await locator.check();
    });
  }

  /* Soft assertion that a list of elements shows exactly these texts, in order */
  async softTexts(locator: Locator, expected: string[], elementName: string)
  {
    await test.step(`Verify texts for : ${elementName}`, async () =>
    {
      await expect.soft(locator).toHaveText(expected);
    });
  }

  /* Double click action that will log the double click in the report */
  async doubleClick(locator: Locator, elementName: string)
  {
    await test.step(`Double click : ${elementName}`, async () =>
    {
      await locator.dblclick();
    });
  }

  /* Set text action that will log the action in the report */
  async setText(locator: Locator, value: string, elementName: string)
  {
    await test.step(`Set text for : ${elementName}`, async () =>
    {
      await locator.fill(value);
    });
  }

  /* Sequential text action that will log typing with delay in the report */
  async setTextSequentially(locator: Locator, value: string, elementName: string, delay: number = 100)
  {
    await test.step(`Set text sequentially for : ${elementName}`, async () =>
    {
      await locator.pressSequentially(value, { delay });
    });
  }

  /* Select option action that will log the action in the report */
  async selectOption(locator: Locator, value: string, elementName: string)
  {
    await test.step(`Select option for : ${elementName}`, async () =>
    {
      await locator.selectOption(value);
    });
  }

  /* Verify element enabled action that will log the action in the report */
  async verifyElementEnabled(locator: Locator, elementName: string)
  {
    await test.step(`Verify element : ${elementName}` + ` is enabled`, async () =>
    {
      await expect.soft(locator).toBeEnabled();
    });
  }

  /* Verify element disabled action that will log the action in the report */
  async verifyElementDisabled(locator: Locator, elementName: string)
  {
    await test.step(`Verify element : ${elementName}` + ` is disabled`, async () =>
    {
      await expect.soft(locator).toBeDisabled();
    });
  }

  /* Wait for a matching network response and log the wait in the report */
  async waitForResponse(page: Page, predicate: (response: Response) => boolean, stepName: string)
  {
    await test.step(`Wait for response : ${stepName}`, async () =>
    {
      await page.waitForResponse(predicate);
    });
  }

  /* Wait for page load state and log the wait in the report */
  async waitForLoadState(page: Page, state: 'load' | 'domcontentloaded' | 'networkidle' = 'load', stepName: string = 'Page Load State')
  {
    await test.step(`Wait for load state : ${stepName}`, async () =>
    {
      await page.waitForLoadState(state);
    });
  }

  /* Browser back navigation that will log the action in the report */
  async goBack(page: Page, stepName: string = 'Navigate Back')
  {
    await test.step(stepName, async () =>
    {
      await page.goBack();
    });
  }

  /* Soft URL assertion that will continue even after failure and log the failure in the report */
  async verifyPageUrl(page: Page, expected: string | RegExp, stepName: string)
  {
    await test.step(`Verify URL for : ${stepName}`, async () =>
    {
      await expect.soft(page).toHaveURL(expected);
    });
  }

  /* Get text action that will log the action in the report */
  async getText(locator: Locator, elementName: string): Promise<any>
  {
    return await test.step(`Get Text for : ${elementName}`, async () =>
    {
      return await locator.innerText();
    });
  }

}
