import { test, expect } from '../../fixtures/db.fixture';
import { getConfig } from '../../utils/envConfig';
import td from '../../testdata/db/sqlServerTestData.json';

/*
 * Database example: read-only SQL Server checks that work on any server (system views only).
 * Skipped, with the reason in the report, until DB_SERVER, DB_NAME, DB_USER and DB_PASSWORD are set.
 * Run: npx playwright test tests/db --project=api-db
 *
 * For application checks, query the application's tables instead, e.g.
 *   db.queryOne('SELECT Status FROM dbo.Orders WHERE OrderNumber = @orderNo', { orderNo })
 */

test.describe('SQL Server database', { tag: ['@db', '@regression'] }, () =>
{
  test('DB-TC01 Connects to the configured database, on a supported SQL Server version', async ({ db }) =>
  {
    const name = await db.scalar<string>('SELECT DB_NAME()');
    expect(name).toBe(getConfig().db.database);

    const server = await db.queryOne<{ major: number }>(
      "SELECT CAST(PARSENAME(CAST(SERVERPROPERTY('ProductVersion') AS nvarchar(128)), 4) AS int) AS major");
    expect(server?.major).toBeGreaterThanOrEqual(td.minimumMajorVersion);
  });

  test('DB-TC02 A query with parameters returns the expected system databases', async ({ db }) =>
  {
    const rows = await db.query<{ name: string }>(
      'SELECT name FROM sys.databases WHERE name IN (@db1, @db2, @db3, @db4) ORDER BY name',
      { db1: td.systemDatabases[0], db2: td.systemDatabases[1], db3: td.systemDatabases[2], db4: td.systemDatabases[3] });
    expect(rows.map(r => r.name)).toEqual([...td.systemDatabases].sort());
  });
});
