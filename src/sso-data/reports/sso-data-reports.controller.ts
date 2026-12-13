
import { Controller, Get, Req } from '@nestjs/common';
import type { Request } from 'express';

import { SessionAuthService } from '../../common/services/session-auth.service.js';
import { SsoDataReportsService } from './sso-data-reports.service.js';

@Controller('sso-data/reports')
export class SsoDataReportsController {
  constructor(
    private readonly reportsService: SsoDataReportsService,
    private readonly sessionAuthService: SessionAuthService,
  ) {}

  @Get('iii-summary')
  async iiiSummary(@Req() req: Request) {
    await this.sessionAuthService.validateSSO(req);
    return this.reportsService.iiiSummary();
  }

  @Get('urn-reference')
  async urnReference(@Req() req: Request) {
    await this.sessionAuthService.validateSSO(req);
    return this.reportsService.urnReference();
  }

  @Get('approved-cases')
  async approvedCases(@Req() req: Request) {
    await this.sessionAuthService.validateSSO(req);
    return this.reportsService.approvedCases();
  }

  @Get('discrepancy')
  async discrepancy(@Req() req: Request) {
    await this.sessionAuthService.validateSSO(req);
    return this.reportsService.discrepancy();
  }

  @Get('daily-dump')
  async dailyDump(@Req() req: Request) {
    await this.sessionAuthService.validateSSO(req);
    return this.reportsService.dailyDump();
  }

  @Get('sp-milestones')
  async spMilestones(@Req() req: Request) {
    await this.sessionAuthService.validateSSO(req);
    return this.reportsService.spMilestones();
  }
}
