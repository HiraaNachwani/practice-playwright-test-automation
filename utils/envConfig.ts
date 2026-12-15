import fs from 'fs';
import path from 'path';
import type { DbConfig } from '../db/SqlServerClient';

export type AppConfig = {
    // Site under test; specs open pages with short paths such as '/practice/forms'
    baseURL: string;
    // Backend API for the `api` fixture (optional)
    apiBaseURL: string;
    // Secret: only from the API_TOKEN environment variable, never from a config file
    apiToken?: string;
    // SQL Server for the `db` fixture, from DB_* variables (tests that use db skip when it is not set)
    db: DbConfig;
};


/** ENV selects config/<env>.json: qa or stage (default). Lower case: file names are case-sensitive on Linux. */
export function currentEnv(): string {
  return process.env.ENV || 'stage';
}

let cachedConfig: AppConfig;

export function getConfig(): AppConfig {
  if (cachedConfig) return cachedConfig;

  // config/default.json holds the shared settings; config/<env>.json only what differs for that
  // environment. It must exist, so a misspelt ENV fails here instead of quietly using the defaults.
  const env = currentEnv();
  const envFile = path.resolve(`config/${env}.json`);
  if (!fs.existsSync(envFile)) throw new Error(`Unknown environment "${env}": ${envFile} does not exist`);

  const data = { ...readJson(path.resolve('config/default.json')), ...readJson(envFile) } as AppConfig;

  // Environment variables win over the config files, so URLs and secrets never have to be written into
  // git-tracked files. See .env.example for the variable names.
  if (process.env.BASE_URL) data.baseURL = process.env.BASE_URL;
  if (process.env.API_BASE_URL) data.apiBaseURL = process.env.API_BASE_URL;
  data.apiToken = process.env.API_TOKEN;

  // The database comes only from DB_* variables: its address is per machine and its password a secret
  const vars = process.env;
  data.db = {
    server: vars.DB_SERVER ?? '',
    port: Number(vars.DB_PORT || 1433),
    database: vars.DB_NAME ?? '',
    user: vars.DB_USER ?? '',
    password: vars.DB_PASSWORD ?? '',
    encrypt: (vars.DB_ENCRYPT ?? 'true').toLowerCase() === 'true',
    trustServerCertificate: (vars.DB_TRUST_SERVER_CERTIFICATE ?? 'false').toLowerCase() === 'true',
  };

  cachedConfig = data;
  return data;
}

function readJson(filePath: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}
