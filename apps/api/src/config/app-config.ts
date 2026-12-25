import { z } from 'zod';

/** Thrown at startup when the environment is unusable; the message is safe to print. */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

const databaseUrl = z
  .string({ error: 'is required' })
  .min(1, 'is required')
  .refine((value) => /^postgres(ql)?:\/\//.test(value), {
    // Never echo the value: it contains the password.
    error: 'must be a PostgreSQL connection URL (postgres://user:password@host:5432/dbname)',
  });

const envSchema = z.object({
  DATABASE_URL: databaseUrl,
  PORT: z.coerce
    .number({ error: 'must be a number' })
    .int('must be an integer')
    .min(1, 'must be between 1 and 65535')
    .max(65535, 'must be between 1 and 65535')
    .default(3000),
  /** How long a request waits for a database connection before failing (-> 503). */
  DB_CONNECTION_TIMEOUT_MS: z.coerce
    .number({ error: 'must be a number' })
    .int('must be an integer')
    .min(100, 'must be at least 100')
    .max(60000, 'must be at most 60000')
    .default(5000),
  CORS_ORIGINS: z.string().optional(),
  /** Override for the directory with lexicon.json, units.json and exercises/ (seed and export). */
  CONTENT_DATA_DIR: z.string().optional(),
  ADMIN_ENABLED: z.enum(['true', 'false'], { error: 'must be true or false' }).default('false'),
  ADMIN_ORIGIN: z.url({ protocol: /^https?$/, error: 'must be an http(s) address' }).default('http://localhost:4300'),
  NODE_ENV: z.string().optional(),
}).refine((env) => env.ADMIN_ENABLED === 'false' || env.NODE_ENV !== 'production', {
  path: ['ADMIN_ENABLED'],
  error: 'the admin has no login yet, so it does not run in production',
});

export interface AppConfig {
  databaseUrl: string;
  port: number;
  dbConnectionTimeoutMs: number;
  /** Allowed browser origins; empty means CORS stays off. */
  corsOrigins: string[];
  contentDataDir: string | null;
  /** null means the admin is off and its routes do not exist. */
  admin: AdminConfig | null;
}

export interface AdminConfig {
  /** The only page that may call /api/admin. */
  origin: string;
}

export const APP_CONFIG = Symbol('APP_CONFIG');

export function parseCorsOrigins(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);
}

/** Validates the environment once; reports every problem by variable name, never by value. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse({
    DATABASE_URL: env['DATABASE_URL'] || undefined,
    PORT: env['PORT'] || undefined,
    DB_CONNECTION_TIMEOUT_MS: env['DB_CONNECTION_TIMEOUT_MS'] || undefined,
    CORS_ORIGINS: env['CORS_ORIGINS'] || undefined,
    CONTENT_DATA_DIR: env['CONTENT_DATA_DIR'] || undefined,
    ADMIN_ENABLED: env['ADMIN_ENABLED'] || undefined,
    ADMIN_ORIGIN: env['ADMIN_ORIGIN'] || undefined,
    NODE_ENV: env['NODE_ENV'] || undefined,
  });

  if (!parsed.success) {
    const lines = parsed.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`);
    throw new ConfigError(
      `Invalid environment configuration:\n${lines.join('\n')}\nSee .env.example and apps/api/README.md.`,
    );
  }

  const data = parsed.data;
  return {
    databaseUrl: data.DATABASE_URL,
    port: data.PORT,
    dbConnectionTimeoutMs: data.DB_CONNECTION_TIMEOUT_MS,
    corsOrigins: parseCorsOrigins(data.CORS_ORIGINS),
    contentDataDir: data.CONTENT_DATA_DIR ?? null,
    admin: data.ADMIN_ENABLED === 'true' ? { origin: new URL(data.ADMIN_ORIGIN).origin } : null,
  };
}
