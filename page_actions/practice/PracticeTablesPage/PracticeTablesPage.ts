import { Locator, Page, test, expect } from '@playwright/test';
import { PracticeTablesPageObjects } from '../../../page_objects/practice/PracticeTablesPageObjects';
import { AssertionUtils } from '../../../utils/assertions.utils';

export type OrderRow = { order: string; customer: string; status: string; amount: string; page: string };

/** "$85,000" -> 85000 */
export const money = (text: string): number => Number(text.replace(/[^0-9.-]/g, ''));

export class PracticeTablesPage extends AssertionUtils
{
  private page: Page;
  private objects: PracticeTablesPageObjects;

  constructor(page: Page)
  {
    super();
    this.page = page;
    this.objects = new PracticeTablesPageObjects(page);
  }

  async open(path: string)
  {
    await test.step(`Open : ${path}`, async () =>
    {
      await this.page.goto(path);
    });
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
    return (await this.objects.visibleRows(table).locator(`td:nth-child(${index + 1})`).allTextContents()).map(t => t.trim());
  }

  async readEmployeeColumn(header: string): Promise<string[]>
  {
    return test.step(`Read Employees column : ${header}`, () => this.readColumn(this.objects.tblEmployees, header));
  }

  /** Salary of the employees in one department, summed */
  async sumSalaries(department?: string): Promise<number>
  {
    return test.step(`Sum Employees salaries${department ? ` in ${department}` : ''}`, async () =>
    {
      const departments = await this.readColumn(this.objects.tblEmployees, 'Department');
      const salaries = await this.readColumn(this.objects.tblEmployees, 'Salary');
      return salaries.filter((_, i) => !department || departments[i] === department).reduce((sum, s) => sum + money(s), 0);
    });
  }

  async sortLeaderboardBy(column: string)
  {
    await this.click(this.objects.sortButton(column), `Sort Leaderboard by ${column}`);
  }

  async readLeaderboardColumn(header: string): Promise<string[]>
  {
    return test.step(`Read Leaderboard column : ${header}`, () => this.readColumn(this.objects.tblLeaderboard, header));
  }

  async verifyLeaderboardSort(column: string, direction: 'ascending' | 'descending')
  {
    await test.step(`Verify Leaderboard sorted by ${column} ${direction}`, async () =>
    {
      await expect.soft(this.objects.sortHeader(column)).toHaveAttribute('aria-sort', direction);
    });
  }

  /** Pages through the Orders table until the order shows; undefined when it is on no page */
  async findOrder(orderNumber: string): Promise<OrderRow | undefined>
  {
    return test.step(`Find order ${orderNumber} across pages`, async () =>
    {
      while (true)
      {
        const row = this.objects.visibleRows(this.objects.tblOrders).filter({ has: this.page.getByRole('cell', { name: orderNumber, exact: true }) });
        if (await row.count())
        {
          const [order, customer, status, amount] = (await row.locator('td').allTextContents()).map(t => t.trim());
          return { order, customer, status, amount, page: ((await this.objects.lblOrdersPageStatus.textContent()) ?? '').trim() };
        }
        if (await this.objects.btnOrdersNext.isDisabled()) return undefined;
        const before = (await this.objects.lblOrdersPageStatus.textContent()) ?? '';
        await this.objects.btnOrdersNext.click();
        await expect(this.objects.lblOrdersPageStatus).not.toHaveText(before);
      }
    });
  }

  async verifyOrdersPageStatus(expected: string)
  {
    await this.softText(this.objects.lblOrdersPageStatus, expected, 'Orders Page Status');
  }

  async verifyOrdersNextDisabled()
  {
    await this.verifyElementDisabled(this.objects.btnOrdersNext, 'Orders Next Button');
  }

  async markTaskDone(task: string)
  {
    await this.click(this.objects.taskRow(task).getByRole('button', { name: 'Mark done' }), `Mark done : ${task}`);
  }

  async deleteTask(task: string)
  {
    await this.click(this.objects.taskRow(task).getByRole('button', { name: 'Delete' }), `Delete : ${task}`);
  }

  async verifyTaskStatus(task: string, expected: string)
  {
    await this.softText(this.objects.taskRow(task).locator('td').nth(1), expected, `Task Status : ${task}`);
    await this.verifyElementDisabled(this.objects.taskRow(task).getByRole('button', { name: 'Mark done' }), `Mark done : ${task}`);
  }

  async verifyTaskRemoved(task: string)
  {
    await this.softNotVisible(this.objects.taskRow(task), `Task row : ${task}`);
  }

  async verifyTasksSummary(expected: string)
  {
    await this.softText(this.objects.lblTasksSummary, expected, 'Tasks Summary');
  }
}
