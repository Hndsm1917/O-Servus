import { Module } from '@nestjs/common';
import { UnitsController } from './units.controller.js';
import { UnitsRepository } from './units.repository.js';

@Module({ controllers: [UnitsController], providers: [UnitsRepository], exports: [UnitsRepository] })
export class UnitsModule {}
