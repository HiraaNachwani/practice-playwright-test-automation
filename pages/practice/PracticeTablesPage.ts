import { Locator, test, expect } from '@playwright/test';
import { BasePage } from '../BasePage';

export type OrderRow = { order: string; customer: string; status: string; amount: string; page: string };

/** "$85,000" -> 85000 */
const money = (text: string): number => Number(text.replace(/[^0-9.-]/g, ''));

/** Header names are the column plus a sort arrow drawn by CSS ("Score ↕"), so match the start */
const columnName = (column: string): RegExp => new RegExp(`^${column.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);

/** Practice site: Web Tables (/practice/tables) */
export class PracticeTablesPage extends BasePage
{
  readonly employeesTable = this.page.locator('#employees');
  readonly leaderboardTable = this.page.locator('#leaderboard');
  readonly ordersTable = this.page.locator('#orders');
  readonly ordersNextButton = this.page.getByRole('navigation', { name: 'Orders pages' }).getByRole('button', { name: 'Next' });
  readonly ordersPageStatus = this.page.getByTestId('page-status');
  readonly tasksTable = this.page.locator('#tasks');
  readonly tasksSummary = this.page.getByTestId('tasks-summary');

  sortButton(column: string): Locator
  {
    return this.leaderboardTable.getByRole('button', { name: columnName(column) });
  }

  /** The header cell, which carries aria-sort */
  sortHeader(column: string): Locator
  {
    return this.leaderboardTable.getByRole('columnheader', { name: columnName(column) });
  }

  taskRow(task: string): Locator
  {
    return this.tasksTable.locator('tbody tr').filter({ has: this.page.getByRole('cell', { name: task, exact: true }) });
  }

  taskStatus(task: string): Locator
  {
    return this.taskRow(task).locator('td').nth(1);
  }

  markDoneButton(task: string): Locator
  {
    return this.taskRow(task).getByRole('button', { name: 'Mark done' });
  }

  deleteButton(task: string): Locator
  {
    return this.taskRow(task).getByRole('button', { name: 'Delete' });
  }

  /** Visible body rows of a table (the paginated table hides the rows of other pages) */
  private visibleRows(table: Locator): Locator
  {
    return table.locator('tbody tr').filter({ visible: true });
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

  readEmployeeColumn(header: string): Promise<string[]>
  {
    return test.step(`Read Employees column: ${header}`, () => this.readColumn(this.employeesTable, header));
  }

  readLeaderboardColumn(header: string): Promise<string[]>
  {
    return test.step(`Read Leaderboard column: ${header}`, () => this.readColumn(this.leaderboardTable, header));
  }

  /** Salary of all employees, or of one department, summed */
  sumSalaries(department?: string): Promise<number>
  {
    return test.step(`Sum salaries${department ? ` in ${department}` : ''}`, async () =>
    {
      const departments = await this.readColumn(this.employeesTable, 'Department');
      const salaries = await this.readColumn(this.employeesTable, 'Salary');
      return salaries.filter((_, i) => !department || departments[i] === department).reduce((sum, s) => sum + money(s), 0);
    });
  }

  /** Pages through the Orders table until the order shows; undefined when it is on no page */
  findOrder(orderNumber: string): Promise<OrderRow | undefined>
  {
    return test.step(`Find order ${orderNumber} across pages`, async () =>
    {
      while (true)
      {
        const row = this.visibleRows(this.ordersTable).filter({ has: this.page.getByRole('cell', { name: orderNumber, exact: true }) });
        if (await row.count())
        {
          const [order, customer, status, amount] = (await row.locator('td').allTextContents()).map(t => t.trim());
          return { order, customer, status, amount, page: ((await this.ordersPageStatus.textContent()) ?? '').trim() };
        }
        if (await this.ordersNextButton.isDisabled()) return undefined;
        const before = (await this.ordersPageStatus.textContent()) ?? '';
        await this.ordersNextButton.click();
        await expect(this.ordersPageStatus).not.toHaveText(before);
      }
    });
  }
}
