import { Module } from '@nestjs/common';

import { SpApplicationsController } from './sp-applications.controller.js';
import { SpApplicationsService } from './sp-applications.service.js';
import { SpApplicationPdfService } from './sp-application-pdf.service.js';

import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { SsoAuthModule } from '../auth/sso/sso-auth.module.js';

import { DocumentsController } from './documents/documents.controller.js';
import { DocumentsService } from './documents/documents.service.js';
import { CommonModule } from '../common/common.module.js';

@Module({
  imports: [PrismaModule, AuthModule, SsoAuthModule, CommonModule],
  controllers: [
    SpApplicationsController,
    DocumentsController,
  ],
  providers: [
    SpApplicationsService,
    DocumentsService,
    SpApplicationPdfService,
  ],
})
export class SpApplicationsModule {}