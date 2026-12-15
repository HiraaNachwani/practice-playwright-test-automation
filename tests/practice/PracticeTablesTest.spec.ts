import { test, expect } from '../../fixtures/base.fixture';
import td from '../../testdata/practice/practiceTablesTestData.json';

/*
 * Practice site, web tables: https://hiraanachwani.com/practice/tables. No sign-in; row actions change only the open page.
 * Run: npx playwright test tests/practice/PracticeTablesTest.spec.ts --project=chromium
 */

test.describe('Tables page', { tag: ['@practice', '@regression'] }, () =>
{
  test.beforeEach(async ({ practiceTablesPage: tables }) =>
  {
    await tables.open(td.path);
  });

  test('TABLES-TC01 The employees table has the expected number of rows and salary totals', async ({ practiceTablesPage: tables }) =>
  {
    // Three independent values: soft checks report every one that is wrong, not only the first
    expect.soft(await tables.readEmployeeColumn('Name'), 'Employees').toHaveLength(td.employeeCount);
    expect.soft(await tables.sumSalaries(), 'Total salary').toBe(td.totalSalary);
    expect.soft(await tables.sumSalaries(td.qaDepartment), `${td.qaDepartment} salary`).toBe(td.qaSalary);
  });

  test('TABLES-TC02 The leaderboard sorts by score, lowest first, then highest first', async ({ practiceTablesPage: tables }) =>
  {
    await tables.sortButton(td.sortColumn).click();
    await expect(tables.sortHeader(td.sortColumn)).toHaveAttribute('aria-sort', 'ascending');
    expect(await tables.readLeaderboardColumn('Player')).toEqual(td.playersByScoreAscending);

    await tables.sortButton(td.sortColumn).click();
    await expect(tables.sortHeader(td.sortColumn)).toHaveAttribute('aria-sort', 'descending');
    expect(await tables.readLeaderboardColumn(td.sortColumn)).toEqual(td.scoresDescending);
  });

  test('TABLES-TC03 An order on a later page is found by paging through the orders table', async ({ practiceTablesPage: tables }) =>
  {
    expect(await tables.findOrder(td.order.order)).toEqual(td.order);
  });

  test('TABLES-TC04 Searching for a missing order stops on the last page', async ({ practiceTablesPage: tables }) =>
  {
    expect(await tables.findOrder(td.missingOrder)).toBeUndefined();

    await expect(tables.ordersPageStatus).toHaveText(td.lastPage);
    await expect(tables.ordersNextButton).toBeDisabled();
  });

  test('TABLES-TC05 Marking a task done and deleting a task update the task summary', async ({ practiceTablesPage: tables }) =>
  {
    await tables.markDoneButton(td.taskToComplete).click();
    await expect(tables.taskStatus(td.taskToComplete)).toHaveText('Done');
    await expect(tables.markDoneButton(td.taskToComplete)).toBeDisabled();
    await expect(tables.tasksSummary).toHaveText(td.summaryAfterDone);

    await tables.deleteButton(td.taskToDelete).click();
    await expect(tables.taskRow(td.taskToDelete)).toBeHidden();
    await expect(tables.tasksSummary).toHaveText(td.summaryAfterDelete);
  });
});
