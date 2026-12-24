import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Response } from 'express';

// Node socket errors plus SQLSTATEs meaning "the database cannot serve us now":
// 3D000 no such database, class 28 (28P01 bad password, 28000 missing role), 57P01/57P03 shutting down / starting up,
// 53300 too many connections. Class 08 (connection exceptions) is matched by prefix.
const CONNECTION_CODES = new Set([
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENOTFOUND',
  'ECONNRESET',
  '3D000',
  '57P01',
  '57P03',
  '53300',
]);

export function isDatabaseUnavailable(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = (error as { code?: unknown }).code;
  if (typeof code === 'string' && (CONNECTION_CODES.has(code) || code.startsWith('08') || code.startsWith('28'))) return true;
  // pg's pool timeout carries no code.
  return /timeout exceeded when trying to connect|Connection terminated|connect ECONNREFUSED/i.test(
    error.message,
  );
}

/** Database trouble becomes 503 (clients may fall back); everything else stays a plain 500. */
@Catch()
export class UnavailableFilter implements ExceptionFilter {
  private readonly logger = new Logger('Http');

  catch(error: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (error instanceof HttpException) {
      response.status(error.getStatus()).json(error.getResponse());
      return;
    }
    if (isDatabaseUnavailable(error)) {
      this.logger.warn('Database unavailable');
      const unavailable = new ServiceUnavailableException('Database unavailable');
      response.status(503).json(unavailable.getResponse());
      return;
    }
    this.logger.error(error instanceof Error ? error.message : 'Unknown error');
    response.status(500).json({ statusCode: 500, message: 'Internal server error' });
  }
}
