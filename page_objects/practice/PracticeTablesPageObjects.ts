import { Locator, Page } from '@playwright/test';

/** Practice site: Web Tables (/practice/tables) */
export class PracticeTablesPageObjects
{
  page: Page;
  tblEmployees: Locator;
  tblLeaderboard: Locator;
  tblOrders: Locator;
  btnOrdersNext: Locator;
  btnOrdersPrevious: Locator;
  lblOrdersPageStatus: Locator;
  tblTasks: Locator;
  lblTasksSummary: Locator;

  constructor(page: Page)
  {
    this.page = page;
    this.tblEmployees = page.locator('#employees');
    this.tblLeaderboard = page.locator('#leaderboard');
    this.tblOrders = page.locator('#orders');
    const ordersPager = page.getByRole('navigation', { name: 'Orders pages' });
    this.btnOrdersNext = ordersPager.getByRole('button', { name: 'Next' });
    this.btnOrdersPrevious = ordersPager.getByRole('button', { name: 'Previous' });
    this.lblOrdersPageStatus = page.getByTestId('page-status');
    this.tblTasks = page.locator('#tasks');
    this.lblTasksSummary = page.getByTestId('tasks-summary');
  }

  /** Visible body rows of a table (the paginated table hides the rows of other pages) */
  visibleRows(table: Locator): Locator
  {
    return table.locator('tbody tr').filter({ visible: true });
  }

  /** Header names are the column plus a sort arrow drawn by CSS ("Score ↕"), so match the start */
  private columnName(column: string): RegExp
  {
    return new RegExp(`^${column.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
  }

  sortButton(column: string): Locator
  {
    return this.tblLeaderboard.getByRole('button', { name: this.columnName(column) });
  }

  /** The header cell, which carries aria-sort */
  sortHeader(column: string): Locator
  {
    return this.tblLeaderboard.getByRole('columnheader', { name: this.columnName(column) });
  }

  taskRow(task: string): Locator
  {
    return this.tblTasks.locator('tbody tr').filter({ has: this.page.getByRole('cell', { name: task, exact: true }) });
  }
}
