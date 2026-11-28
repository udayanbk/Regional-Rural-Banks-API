
import { Module } from '@nestjs/common';

import { SpApplicationsController } from './sp-applications.controller.js';
import { SpApplicationsService } from './sp-applications.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { DocumentsController } from "./documents/documents.controller.js";
import { DocumentsService } from "./documents/documents.service.js";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [SpApplicationsController, DocumentsController,],
  providers: [SpApplicationsService, DocumentsService],
})
export class SpApplicationsModule {}
