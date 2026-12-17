
import { Controller, Get, Param, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';

import { SessionAuthService } from '../../common/services/session-auth.service.js';
import { SsoDataReportsService } from './sso-data-reports.service.js';

@Controller('sso-data/reports')
export class SsoDataReportsController {
    constructor(
        private readonly reportsService: SsoDataReportsService,
        private readonly sessionAuthService: SessionAuthService,
    ) { }


    @Get('sso/examinations/bulk-upload/response')
    async downloadBulkExamResponse(
        @Req() req: Request,
        @Param('fileId') fileId: string,
        @Res() res: Response,
    ) {

        await this.sessionAuthService.validateSSO(req);
        const file = await this.reportsService.getBulkExamResponseFile();
        return res.download(file.filePath, file.fileName);
    }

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
    async downloadDailyDump(
        @Req() req: Request,
        @Res() res: Response,
    ) {
        await this.sessionAuthService.validateSSO(req);

        const buffer = await this.reportsService.downloadDailyDump();

        const date = new Date().toISOString().slice(0, 10);

        res.setHeader(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        );

        res.setHeader(
            'Content-Disposition',
            `attachment; filename="RRB_Daily_Dump_${date}.xlsx"`,
        );

        res.setHeader('Content-Length', buffer.length);

        return res.status(200).send(buffer);
    }

    @Get('sp-milestones')
    async spMilestones(@Req() req: Request) {
        await this.sessionAuthService.validateSSO(req);
        return this.reportsService.spMilestones();
    }

    @Get('pending-batch-export')
    async pendingBatchExport(
        @Req() req: Request,
        @Res() res: Response,
    ) {
        const ssoUser = await this.sessionAuthService.validateSSO(req);

        const buffer = await this.reportsService.pendingBatchExport(ssoUser);

        const fileName = 'RRB_SP_Pending_Batch_ID_Report.xlsx';

        res.setHeader(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        );

        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${fileName}"`,
        );

        return res.status(200).send(buffer);
    }
}
