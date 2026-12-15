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
    // SQL Server for the `db` fixture (optional: tests that use db skip when it is not set)
    db?: DbConfig;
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

  // Values from the environment win over the config file, so URLs and secrets never have to be written into the
  // (git-tracked) config files. See .env.example for the variable names.
  if (process.env.BASE_URL) data.baseURL = process.env.BASE_URL;
  if (process.env.API_BASE_URL) data.apiBaseURL = process.env.API_BASE_URL;
  data.apiToken = process.env.API_TOKEN;

  const db = { ...data.db } as Partial<DbConfig>;
  if (process.env.DB_SERVER) db.server = process.env.DB_SERVER;
  if (process.env.DB_PORT) db.port = Number(process.env.DB_PORT);
  if (process.env.DB_NAME) db.database = process.env.DB_NAME;
  if (process.env.DB_USER) db.user = process.env.DB_USER;
  if (process.env.DB_PASSWORD) db.password = process.env.DB_PASSWORD;
  if (process.env.DB_ENCRYPT) db.encrypt = process.env.DB_ENCRYPT.toLowerCase() === 'true';
  if (process.env.DB_TRUST_SERVER_CERTIFICATE) db.trustServerCertificate = process.env.DB_TRUST_SERVER_CERTIFICATE.toLowerCase() === 'true';
  data.db = db as DbConfig;

  cachedConfig = data;
  return data;
}

/**
 * testdata/<section>/<fileName>.json, shared by every environment. When the data of one environment
 * differs, put only those values in testdata/<section>/<env>/<fileName>.json: its top-level keys
 * replace the shared ones.
 */
export function getTestData<T = Record<string, unknown>>(section: string, fileName: string): T {
  const env = currentEnv();
  const shared = readJson(path.resolve(`testdata/${section}/${fileName}.json`));
  const envFile = path.resolve(`testdata/${section}/${env}/${fileName}.json`);
  return { ...shared, ...(fs.existsSync(envFile) ? readJson(envFile) : {}) } as T;
}

function readJson(filePath: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}
