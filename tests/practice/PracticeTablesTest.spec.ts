import { test } from '../../fixtures/base.fixture';
import { getTestData } from '../../utils/envConfig';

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

type TablesTestData = {
  path: string;
  employeeCount: number;
  totalSalary: number;
  qaDepartment: string;
  qaSalary: number;
  sortColumn: string;
  playersByScoreAscending: string[];
  scoresDescending: string[];
  order: { order: string; customer: string; status: string; amount: string; page: string };
  missingOrder: string;
  lastPage: string;
  taskToComplete: string;
  taskToDelete: string;
  summaryAfterDone: string;
  summaryAfterDelete: string;
};

const td = getTestData<TablesTestData>('practice', 'practiceTablesTestData');
const TAGS = { tag: ['@practice', '@regression'] };

test.describe('Practice: Web Tables', () =>
{
  test('S1 Read, sum, sort, page through and act on table rows', TAGS, async ({ pom }) =>
  {
    const tables = pom.practiceTablesPage;
    await tables.open(td.path);

    await test.step('Static table: count and sum', async () =>
    {
      const names = await tables.readEmployeeColumn('Name');
      await tables.softEquals(names.length, td.employeeCount, 'Employee count');
      await tables.softEquals(await tables.sumSalaries(), td.totalSalary, 'Total salary');
      await tables.softEquals(await tables.sumSalaries(td.qaDepartment), td.qaSalary, `${td.qaDepartment} salary`);
    });

    await test.step('Sortable table: ascending, then descending', async () =>
    {
      await tables.sortLeaderboardBy(td.sortColumn);
      await tables.verifyLeaderboardSort(td.sortColumn, 'ascending');
      await tables.softEquals(await tables.readLeaderboardColumn('Player'), td.playersByScoreAscending, 'Players by score, ascending');
      await tables.sortLeaderboardBy(td.sortColumn);
      await tables.verifyLeaderboardSort(td.sortColumn, 'descending');
      await tables.softEquals(await tables.readLeaderboardColumn(td.sortColumn), td.scoresDescending, 'Scores, descending');
    });

    await test.step('Paginated table: find an order across pages', async () =>
    {
      await tables.softEquals(await tables.findOrder(td.order.order), td.order, `Order ${td.order.order}`);
      await tables.softEquals(await tables.findOrder(td.missingOrder), undefined, `Missing order ${td.missingOrder}`);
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
