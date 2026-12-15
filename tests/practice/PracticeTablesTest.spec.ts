import { test, expect } from '../../fixtures/base.fixture';
import td from '../../testdata/practice/practiceTablesTestData.json';

/*
 * =====================================================================================================
 * Practice site — Web Tables
 * Page: https://hiraanachwani.com/practice/tables. No sign-in; row actions change only the open page.
 * =====================================================================================================
 *
 * HOW TO RUN
 *   ENV=qa npx playwright test tests/practice/PracticeTablesTest.spec.ts --project=chromium
 *
 * COVERAGE
 *   S1  Static table: count rows, sum a column, sum for one department
 *   S1  Sortable table: ascending then descending, aria-sort reported
 *   S1  Paginated table: find an order on a later page; a missing order ends on the last page
 *   S1  Row actions: mark a task done, delete a task, summary updates
 */

const TAGS = { tag: ['@practice', '@regression'] };

test.describe('Practice: Web Tables', () =>
{
  test('S1 Read, sum, sort, page through and act on table rows', TAGS, async ({ practiceTablesPage: tables }) =>
  {
    await tables.open(td.path);

    await test.step('Static table: count and sum', async () =>
    {
      const names = await tables.readEmployeeColumn('Name');
      expect.soft(names.length, 'Employee count').toEqual(td.employeeCount);
      expect.soft(await tables.sumSalaries(), 'Total salary').toEqual(td.totalSalary);
      expect.soft(await tables.sumSalaries(td.qaDepartment), `${td.qaDepartment} salary`).toEqual(td.qaSalary);
    });

    await test.step('Sortable table: ascending, then descending', async () =>
    {
      await tables.sortLeaderboardBy(td.sortColumn);
      await tables.verifyLeaderboardSort(td.sortColumn, 'ascending');
      expect.soft(await tables.readLeaderboardColumn('Player'), 'Players by score, ascending').toEqual(td.playersByScoreAscending);
      await tables.sortLeaderboardBy(td.sortColumn);
      await tables.verifyLeaderboardSort(td.sortColumn, 'descending');
      expect.soft(await tables.readLeaderboardColumn(td.sortColumn), 'Scores, descending').toEqual(td.scoresDescending);
    });

    await test.step('Paginated table: find an order across pages', async () =>
    {
      expect.soft(await tables.findOrder(td.order.order), `Order ${td.order.order}`).toEqual(td.order);
      expect.soft(await tables.findOrder(td.missingOrder), `Missing order ${td.missingOrder}`).toEqual(undefined);
      await tables.verifyOrdersPageStatus(td.lastPage);
      await tables.verifyOrdersNextDisabled();
    });

    await test.step('Row actions: mark done, delete', async () =>
    {
      await tables.markTaskDone(td.taskToComplete);
      await tables.verifyTaskStatus(td.taskToComplete, 'Done');
      await tables.verifyTasksSummary(td.summaryAfterDone);
      await tables.deleteTask(td.taskToDelete);
      await tables.verifyTaskRemoved(td.taskToDelete);
      await tables.verifyTasksSummary(td.summaryAfterDelete);
    });
  });
});
