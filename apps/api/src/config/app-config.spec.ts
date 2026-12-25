import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig, parseCorsOrigins } from './app-config.js';

const URL = 'postgres://user:s3cret@localhost:5432/db';

describe('loadConfig', () => {
  it('applies defaults', () => {
    expect(loadConfig({ DATABASE_URL: URL })).toEqual({
      databaseUrl: URL,
      port: 3000,
      dbConnectionTimeoutMs: 5000,
      corsOrigins: [],
      contentDataDir: null,
      admin: null,
    });
  });

  it('parses port and CORS origins', () => {
    const config = loadConfig({
      DATABASE_URL: URL,
      PORT: '8080',
      CORS_ORIGINS: 'http://localhost:4200/, https://example.org ,',
    });
    expect(config.port).toBe(8080);
    expect(config.corsOrigins).toEqual(['http://localhost:4200', 'https://example.org']);
  });

  it('fails fast when DATABASE_URL is missing', () => {
    expect(() => loadConfig({})).toThrow(ConfigError);
    expect(() => loadConfig({})).toThrow(/DATABASE_URL: is required/);
  });

  it('treats an empty DATABASE_URL as missing', () => {
    expect(() => loadConfig({ DATABASE_URL: '' })).toThrow(/DATABASE_URL/);
  });

  it('rejects a non-postgres URL without echoing the value', () => {
    const bad = 'mysql://user:hunter2@host/db';
    try {
      loadConfig({ DATABASE_URL: bad });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      expect((error as Error).message).toMatch(/DATABASE_URL/);
      expect((error as Error).message).not.toContain('hunter2');
    }
  });

  it('rejects a too small DB_CONNECTION_TIMEOUT_MS', () => {
    expect(() => loadConfig({ DATABASE_URL: URL, DB_CONNECTION_TIMEOUT_MS: '5' })).toThrow(
      /DB_CONNECTION_TIMEOUT_MS/,
    );
  });

  it.each(['abc', '0', '70000', '3.5'])('rejects PORT=%s', (port) => {
    expect(() => loadConfig({ DATABASE_URL: URL, PORT: port })).toThrow(/PORT/);
  });
});

describe('admin', () => {
  it('is switched on by its own variable and trusts one address', () => {
    expect(loadConfig({ DATABASE_URL: URL, ADMIN_ENABLED: 'true' }).admin).toEqual({
      origin: 'http://localhost:4300',
    });
    expect(
      loadConfig({ DATABASE_URL: URL, ADMIN_ENABLED: 'true', ADMIN_ORIGIN: 'http://localhost:4400/' }).admin,
    ).toEqual({ origin: 'http://localhost:4400' });
  });

  it('does not start in production: there is no login', () => {
    const env = { DATABASE_URL: URL, NODE_ENV: 'production' };
    expect(() => loadConfig({ ...env, ADMIN_ENABLED: 'true' })).toThrow(/ADMIN_ENABLED: .*no login/);
    expect(loadConfig(env).admin).toBeNull();
  });

  it.each([
    ['ADMIN_ENABLED', 'yes'],
    ['ADMIN_ORIGIN', 'localhost'],
    ['ADMIN_ORIGIN', 'ftp://localhost'],
  ])('rejects %s=%s', (name, value) => {
    expect(() => loadConfig({ DATABASE_URL: URL, [name]: value })).toThrow(new RegExp(name));
  });
});

describe('parseCorsOrigins', () => {
  it('returns an empty list when unset', () => {
    expect(parseCorsOrigins(undefined)).toEqual([]);
  });
});
