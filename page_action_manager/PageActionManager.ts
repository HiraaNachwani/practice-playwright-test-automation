import { Page } from '@playwright/test';
import { PracticeFormsPage } from '../page_actions/practice/PracticeFormsPage/PracticeFormsPage';
import { PracticeButtonsPage } from '../page_actions/practice/PracticeButtonsPage/PracticeButtonsPage';
import { PracticeAlertsPage } from '../page_actions/practice/PracticeAlertsPage/PracticeAlertsPage';
import { PracticeFramesWindowsPage } from '../page_actions/practice/PracticeFramesWindowsPage/PracticeFramesWindowsPage';
import { PracticeTablesPage } from '../page_actions/practice/PracticeTablesPage/PracticeTablesPage';

/** One entry point to every page, given to tests as the `pom` fixture */
export class PageActionManager
{
  readonly page: Page;

  // Practice site pages (https://hiraanachwani.com/practice/)
  practiceFormsPage: PracticeFormsPage;
  practiceButtonsPage: PracticeButtonsPage;
  practiceAlertsPage: PracticeAlertsPage;
  practiceFramesWindowsPage: PracticeFramesWindowsPage;
  practiceTablesPage: PracticeTablesPage;

  constructor(page: Page)
  {
    this.page = page;
    this.practiceFormsPage = new PracticeFormsPage(this.page);
    this.practiceButtonsPage = new PracticeButtonsPage(this.page);
    this.practiceAlertsPage = new PracticeAlertsPage(this.page);
    this.practiceFramesWindowsPage = new PracticeFramesWindowsPage(this.page);
    this.practiceTablesPage = new PracticeTablesPage(this.page);
  }
}
