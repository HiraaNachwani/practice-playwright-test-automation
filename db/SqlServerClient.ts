import sql from 'mssql';
import { test } from '@playwright/test';

/** SQL Server connection settings: config/default.json "db", overridden by DB_* environment variables. The password comes only from DB_PASSWORD. */
export type DbConfig = {
  server: string;
  port?: number;
  database: string;
  user: string;
  password: string;
  // true for Azure SQL and most servers; set trustServerCertificate for a self-signed certificate
  encrypt?: boolean;
  trustServerCertificate?: boolean;
};

/** Query parameters, bound by name: { sku: 'ABC' } is @sku in the SQL text. */
export type SqlParams = Record<string, unknown>;

export function isDbConfigured(cfg: Partial<DbConfig> | undefined): cfg is DbConfig {
  return !!(cfg?.server && cfg.database && cfg.user && cfg.password);
}

/**
 * Thin wrapper over an mssql connection pool for database validation.
 * Connects on the first query, so a worker that never queries never opens a connection.
 * Always pass values as params (never build them into the SQL text) so they are sent as typed parameters.
 * Use a read-only login (db_datareader) for validation: nothing here stops a statement from writing.
 */
export class SqlServerClient
{
  private pool?: Promise<sql.ConnectionPool>;

  constructor(private readonly cfg: DbConfig) {}

  private connect(): Promise<sql.ConnectionPool>
  {
    this.pool ??= new sql.ConnectionPool({
      server: this.cfg.server,
      port: this.cfg.port ?? 1433,
      database: this.cfg.database,
      user: this.cfg.user,
      password: this.cfg.password,
      options: {
        encrypt: this.cfg.encrypt ?? true,
        trustServerCertificate: this.cfg.trustServerCertificate ?? false,
      },
      pool: { max: 5, min: 0, idleTimeoutMillis: 30_000 },
      connectionTimeout: 30_000,
      requestTimeout: 30_000,
    }).connect().catch((err: unknown) => {
      this.pool = undefined;   // let the next query retry instead of reusing a failed connect
      throw err;
    });
    return this.pool;
  }

  /** All rows of the first result set */
  async query<T = Record<string, unknown>>(text: string, params: SqlParams = {}): Promise<T[]>
  {
    return test.step(`DB query: ${text.replace(/\s+/g, ' ').trim().slice(0, 120)}`, async () =>
    {
      const request = (await this.connect()).request();
      for (const [name, value] of Object.entries(params)) request.input(name, value);
      const result = await request.query<T>(text);
      return result.recordset ?? [];
    });
  }

  /** The first row, or undefined when there is none */
  async queryOne<T = Record<string, unknown>>(text: string, params: SqlParams = {}): Promise<T | undefined>
  {
    return (await this.query<T>(text, params))[0];
  }

  /** The first column of the first row, e.g. SELECT COUNT(*) ... */
  async scalar<T = unknown>(text: string, params: SqlParams = {}): Promise<T | undefined>
  {
    const row = await this.queryOne<Record<string, unknown>>(text, params);
    return row ? (Object.values(row)[0] as T) : undefined;
  }

  async close(): Promise<void>
  {
    const pool = this.pool;
    this.pool = undefined;
    if (pool) await (await pool.catch(() => undefined))?.close();
  }
}
