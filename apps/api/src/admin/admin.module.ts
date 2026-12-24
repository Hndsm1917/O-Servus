import { Module } from '@nestjs/common';
import { LexiconModule } from '../lexicon/lexicon.module.js';
import { UnitsModule } from '../units/units.module.js';
import { AdminController } from './admin.controller.js';
import { AdminRepository } from './admin.repository.js';
import { AdminService } from './admin.service.js';

@Module({
  imports: [LexiconModule, UnitsModule],
  controllers: [AdminController],
  providers: [AdminService, AdminRepository],
})
export class AdminModule {}
