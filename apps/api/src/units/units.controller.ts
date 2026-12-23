import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Exercise, Unit } from '@o-servus/shared';
import { errorSchema, exerciseSchema, unitSchema } from '../common/openapi-schemas.js';
import { UnitIdPipe } from '../common/pipes.js';
import { NOT_LOADED, UNKNOWN_UNIT, UnitsRepository } from './units.repository.js';

const NOT_LOADED_MESSAGE = 'Content not loaded (run db:seed)';
const unavailable = { description: 'Database down or content not loaded.', schema: errorSchema };

@ApiTags('units')
@Controller('units')
export class UnitsController {
  constructor(private readonly repository: UnitsRepository) {}

  @Get()
  @ApiOkResponse({
    description: 'Unit[] in course order, same as public/data/units.json.',
    schema: { type: 'array', items: unitSchema },
  })
  @ApiServiceUnavailableResponse(unavailable)
  async findAll(): Promise<Unit[]> {
    const units = await this.repository.findAll();
    if (units === NOT_LOADED) throw new ServiceUnavailableException(NOT_LOADED_MESSAGE);
    return units;
  }

  @Get(':unitId/exercises')
  @ApiParam({ name: 'unitId', example: 'day-15' })
  @ApiOkResponse({
    description: 'Exercise[] of the unit, same as public/data/exercises/<unitId>.json.',
    schema: { type: 'array', items: exerciseSchema },
  })
  @ApiBadRequestResponse({ description: 'Malformed unit id.', schema: errorSchema })
  @ApiNotFoundResponse({
    description: 'Unknown unit, or a unit that has no exercises yet.',
    schema: errorSchema,
  })
  @ApiServiceUnavailableResponse(unavailable)
  async findExercises(@Param('unitId', UnitIdPipe) unitId: string): Promise<Exercise[]> {
    // 404 for both cases on purpose: the web unit page shows "coming soon" on 404.
    const exercises = await this.repository.findExercises(unitId);
    if (exercises === NOT_LOADED) throw new ServiceUnavailableException(NOT_LOADED_MESSAGE);
    if (exercises === UNKNOWN_UNIT) throw new NotFoundException(`Unit "${unitId}" not found`);
    if (exercises.length === 0) {
      throw new NotFoundException(`Unit "${unitId}" has no exercises yet`);
    }
    return exercises;
  }
}
