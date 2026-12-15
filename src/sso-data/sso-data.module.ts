
import { Module } from '@nestjs/common';

import { SessionAuthService } from '../common/services/session-auth.service.js';
import { SsoDataUploadsController } from './uploads/sso-data-uploads.controller.js';
import { SsoDataUploadsService } from './uploads/sso-data-uploads.service.js';
import { SsoDataReportsController } from './reports/sso-data-reports.controller.js';
import { SsoDataReportsService } from './reports/sso-data-reports.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { ExcelModule } from '../common/services/excel/excel.module.js';

@Module({
    imports: [
        AuthModule,
        ExcelModule
    ],
  controllers: [
    SsoDataUploadsController,
    SsoDataReportsController,
  ],
  providers: [
    SsoDataUploadsService,
    SsoDataReportsService,

],
})
export class SsoDataModule {}
