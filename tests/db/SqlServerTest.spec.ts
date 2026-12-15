import { test, expect } from '../../fixtures/db.fixture';
import { getConfig, getTestData } from '../../utils/envConfig';

/*
 * =====================================================================================================
 * Database example — SQL Server checks that work on any server (system views only, read-only).
 * Skipped, with the reason in the report, until DB_SERVER, DB_NAME, DB_USER and DB_PASSWORD are set.
 * =====================================================================================================
 *
 * HOW TO RUN
 *   DB_SERVER=... DB_NAME=... DB_USER=... DB_PASSWORD=... npx playwright test tests/db --project=chromium
 *
 * COVERAGE
 *   Connection: connected to the configured database, supported server version   (scalar, queryOne)
 *   Parameterised query: system databases are listed                              (query with @params)
 *
 * For application checks, replace the system views with the application's tables, e.g.
 *   db.queryOne('SELECT Status FROM dbo.Orders WHERE OrderNumber = @orderNo', { orderNo })
 */

type SqlServerTestData = { systemDatabases: string[]; minimumMajorVersion: number };

const td = getTestData<SqlServerTestData>('db', 'sqlServerTestData');
const TAGS = { tag: ['@db', '@regression'] };

test.describe('SQL Server', () =>
{
  test('Connects to the configured database on a supported version', TAGS, async ({ db }) =>
  {
    const name = await db.scalar<string>('SELECT DB_NAME()');
    expect(name).toBe(getConfig().db!.database);

    const server = await db.queryOne<{ major: number }>(
      "SELECT CAST(PARSENAME(CAST(SERVERPROPERTY('ProductVersion') AS nvarchar(128)), 4) AS int) AS major");
    expect(server?.major).toBeGreaterThanOrEqual(td.minimumMajorVersion);
  });

  test('Parameterised query returns the system databases', TAGS, async ({ db }) =>
  {
    const rows = await db.query<{ name: string }>(
      'SELECT name FROM sys.databases WHERE name IN (@db1, @db2, @db3, @db4) ORDER BY name',
      { db1: td.systemDatabases[0], db2: td.systemDatabases[1], db3: td.systemDatabases[2], db4: td.systemDatabases[3] });
    expect(rows.map(r => r.name)).toEqual([...td.systemDatabases].sort());
  });
});
