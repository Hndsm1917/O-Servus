import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { healthSchema } from '../common/openapi-schemas.js';
import { HealthRepository } from './health.repository.js';

export interface HealthResponse {
  status: 'ok' | 'error';
  db: 'up' | 'down';
}

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly repository: HealthRepository) {}

  @Get()
  @ApiOkResponse({ description: 'API and database are reachable.', schema: healthSchema })
  @ApiServiceUnavailableResponse({ description: 'The database does not answer.', schema: healthSchema })
  async check(): Promise<HealthResponse> {
    if (!(await this.repository.ping())) {
      const body: HealthResponse = { status: 'error', db: 'down' };
      throw new ServiceUnavailableException(body);
    }
    return { status: 'ok', db: 'up' };
  }
}
