import { type CanActivate, type ExecutionContext, ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';

const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

/**
 * Stands in for a login while the admin runs on the editor's own computer.
 * Other computers cannot connect at all (main.ts); this keeps out other web
 * pages open in the same browser. They always send their own `Origin` with a
 * change, and a foreign name pointed at this computer shows up in `Host`.
 */
@Injectable()
export class AdminAccessGuard implements CanActivate {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const { origin } = request.headers;
    const foreignPage = origin !== undefined && origin !== this.config.admin?.origin;

    if (foreignPage || !LOCAL_HOSTS.includes(request.hostname)) {
      throw new ForbiddenException('The admin answers only its own page');
    }
    return true;
  }
}
