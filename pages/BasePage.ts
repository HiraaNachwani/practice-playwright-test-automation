import { Page } from '@playwright/test';

/** What every page class shares: the Playwright page, and opening a path relative to baseURL */
export abstract class BasePage
{
  constructor(protected readonly page: Page) {}

  async open(path: string)
  {
    await this.page.goto(path);
  }
}
