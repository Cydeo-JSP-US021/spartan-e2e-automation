import dotenv from 'dotenv';
import path from 'path';

dotenv.config({
  path: path.resolve(process.cwd(), '.env'),
  quiet: true,
});

function parseNumber(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === '') return fallback;
  return value.trim().toLowerCase() === 'true';
}

function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

function normalizeLeadingSlash(routePath: string): string {
  return routePath.startsWith('/') ? routePath : `/${routePath}`;
}

const baseUrl = trimTrailingSlash(
  process.env.BASE_URL ?? 'https://spartan-app-new-nonsecure.onrender.com',
);
const apiBasePath = trimTrailingSlash(
  normalizeLeadingSlash(process.env.API_BASE_PATH ?? '/api/v2'),
);
const webBasePath = trimTrailingSlash(
  normalizeLeadingSlash(process.env.WEB_BASE_PATH ?? '/web/v2'),
);

export const envConfig = {
  baseUrl,
  apiBasePath,
  webBasePath,
  testEnv: process.env.TEST_ENV ?? 'nonsecure',

  // Secrets loaded exclusively from .env / CI secret store
  apiUsername: process.env.API_USERNAME ?? '',
  apiPassword: process.env.API_PASSWORD ?? '',
  apiToken: process.env.API_TOKEN ?? '',

  // Execution & timeout controls
  headless: parseBoolean(process.env.HEADLESS, true),
  workers: parseNumber(process.env.WORKERS, 2),
  defaultTimeoutMs: parseNumber(process.env.DEFAULT_TIMEOUT_MS, 45_000),
  actionTimeoutMs: parseNumber(process.env.ACTION_TIMEOUT_MS, 15_000),
  navigationTimeoutMs: parseNumber(process.env.NAVIGATION_TIMEOUT_MS, 30_000),
  expectTimeoutMs: parseNumber(process.env.EXPECT_TIMEOUT_MS, 10_000),
  warmupTimeoutMs: parseNumber(process.env.WARMUP_TIMEOUT_MS, 90_000),

  // Test data isolation prefix
  testDataPrefix: process.env.TEST_DATA_PREFIX ?? 'PW_AUTO',

  apiPath(endpoint = ''): string {
    if (!endpoint) return apiBasePath;
    return `${apiBasePath}${normalizeLeadingSlash(endpoint)}`;
  },

  webPath(route = ''): string {
    if (!route) return webBasePath;
    return `${webBasePath}${normalizeLeadingSlash(route)}`;
  },

  getAuthHeaders(): Record<string, string> {
    if (this.apiToken) {
      return { Authorization: `Bearer ${this.apiToken}` };
    }
    if (this.apiUsername && this.apiPassword) {
      const encoded = Buffer.from(`${this.apiUsername}:${this.apiPassword}`).toString('base64');
      return { Authorization: `Basic ${encoded}` };
    }
    return {};
  },
} as const;
