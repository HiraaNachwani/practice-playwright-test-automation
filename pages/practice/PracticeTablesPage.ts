import { Locator, Page, test, expect } from '@playwright/test';
import { BasePage } from '../BasePage';

export type OrderRow = { order: string; customer: string; status: string; amount: string; page: string };

/** "$85,000" -> 85000 */
export const money = (text: string): number => Number(text.replace(/[^0-9.-]/g, ''));

/** Practice site: Web Tables (/practice/tables) */
export class PracticeTablesPage extends BasePage
{
  readonly tblEmployees: Locator;
  readonly tblLeaderboard: Locator;
  readonly tblOrders: Locator;
  readonly btnOrdersNext: Locator;
  readonly btnOrdersPrevious: Locator;
  readonly lblOrdersPageStatus: Locator;
  readonly tblTasks: Locator;
  readonly lblTasksSummary: Locator;

  constructor(page: Page)
  {
    super(page);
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

  /**
   * Texts of one column of the visible rows, found by its header text.
   * Reads DOM text (allTextContents), not rendered text: the page shows headers in upper case with CSS.
   */
  private async readColumn(table: Locator, header: string): Promise<string[]>
  {
    const headers = (await table.locator('thead th').allTextContents()).map(h => h.trim());
    const index = headers.indexOf(header);
    if (index < 0) throw new Error(`Column "${header}" not found; columns are: ${headers.join(', ')}`);
    return (await this.visibleRows(table).locator(`td:nth-child(${index + 1})`).allTextContents()).map(t => t.trim());
  }

  async readEmployeeColumn(header: string): Promise<string[]>
  {
    return test.step(`Read Employees column : ${header}`, () => this.readColumn(this.tblEmployees, header));
  }

  /** Salary of the employees in one department, summed */
  async sumSalaries(department?: string): Promise<number>
  {
    return test.step(`Sum Employees salaries${department ? ` in ${department}` : ''}`, async () =>
    {
      const departments = await this.readColumn(this.tblEmployees, 'Department');
      const salaries = await this.readColumn(this.tblEmployees, 'Salary');
      return salaries.filter((_, i) => !department || departments[i] === department).reduce((sum, s) => sum + money(s), 0);
    });
  }

  async sortLeaderboardBy(column: string)
  {
    await this.sortButton(column).click();
  }

  async readLeaderboardColumn(header: string): Promise<string[]>
  {
    return test.step(`Read Leaderboard column : ${header}`, () => this.readColumn(this.tblLeaderboard, header));
  }

  async verifyLeaderboardSort(column: string, direction: 'ascending' | 'descending')
  {
    await expect.soft(this.sortHeader(column), `Leaderboard sorted by ${column} ${direction}`)
      .toHaveAttribute('aria-sort', direction);
  }

  /** Pages through the Orders table until the order shows; undefined when it is on no page */
  async findOrder(orderNumber: string): Promise<OrderRow | undefined>
  {
    return test.step(`Find order ${orderNumber} across pages`, async () =>
    {
      while (true)
      {
        const row = this.visibleRows(this.tblOrders).filter({ has: this.page.getByRole('cell', { name: orderNumber, exact: true }) });
        if (await row.count())
        {
          const [order, customer, status, amount] = (await row.locator('td').allTextContents()).map(t => t.trim());
          return { order, customer, status, amount, page: ((await this.lblOrdersPageStatus.textContent()) ?? '').trim() };
        }
        if (await this.btnOrdersNext.isDisabled()) return undefined;
        const before = (await this.lblOrdersPageStatus.textContent()) ?? '';
        await this.btnOrdersNext.click();
        await expect(this.lblOrdersPageStatus).not.toHaveText(before);
      }
    });
  }

  async verifyOrdersPageStatus(expected: string)
  {
    await expect.soft(this.lblOrdersPageStatus, 'Orders page status').toHaveText(expected);
  }

  async verifyOrdersNextDisabled()
  {
    await expect.soft(this.btnOrdersNext, 'Orders Next button').toBeDisabled();
  }

  async markTaskDone(task: string)
  {
    await this.taskRow(task).getByRole('button', { name: 'Mark done' }).click();
  }

  async deleteTask(task: string)
  {
    await this.taskRow(task).getByRole('button', { name: 'Delete' }).click();
  }

  async verifyTaskStatus(task: string, expected: string)
  {
    await expect.soft(this.taskRow(task).locator('td').nth(1), `Task status: ${task}`).toHaveText(expected);
    await expect.soft(this.taskRow(task).getByRole('button', { name: 'Mark done' }), `Mark done: ${task}`).toBeDisabled();
  }

  async verifyTaskRemoved(task: string)
  {
    await expect.soft(this.taskRow(task), `Task row removed: ${task}`).toBeHidden();
  }

  async verifyTasksSummary(expected: string)
  {
    await expect.soft(this.lblTasksSummary, 'Tasks summary').toHaveText(expected);
  }
}
