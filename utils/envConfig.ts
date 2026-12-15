import fs from 'fs';
import path from 'path';
import type { SharePointConfig } from './sharePointUploader';
import type { DbConfig } from '../db/SqlServerClient';

export type AppConfig = {
    // Site under test; specs open pages with short paths such as '/practice/forms'
    baseURL: string;
    // Backend API for the `api` fixture (optional)
    apiBaseURL: string;
    apiToken: string;
    // SQL Server for the `db` fixture (optional: tests that use db skip when it is not set)
    db?: DbConfig;
    // Report upload used by the execution email reporter (optional)
    sharePoint?: SharePointConfig;
};


let cachedConfig: AppConfig;

export function getConfig(): AppConfig {
  if (cachedConfig) return cachedConfig;

  const env = process.env.TEST_ENV || 'stage';
  const filePath = path.resolve(`config/${env}.json`);

  const data: AppConfig = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

  // Values from the environment win over the config file, so URLs and secrets never have to be written into the
  // (git-tracked) config/<env>.json. See .env.example for the variable names.
  if (process.env.BASE_URL) data.baseURL = process.env.BASE_URL;
  if (process.env.API_BASE_URL) data.apiBaseURL = process.env.API_BASE_URL;
  if (process.env.API_TOKEN) data.apiToken = process.env.API_TOKEN;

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

export function getTestData<T = Record<string, unknown>>(section: string, fileName: string): T {
  const env = process.env.TEST_ENV || 'stage';
  const filePath = path.resolve(`testdata/${section}/${env}/${fileName}.json`);
  return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
}
