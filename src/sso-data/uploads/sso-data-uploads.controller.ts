
import {
    BadRequestException,
    Controller,
    Post,
    Req,
    UploadedFile,
    UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';

import { SessionAuthService } from '../../common/services/session-auth.service.js';
import { SsoDataUploadsService } from './sso-data-uploads.service.js';
import { SSO_ROLES } from '../../common/constants/roles.constant.js';

@Controller('sso-data/uploads')
export class SsoDataUploadsController {
    constructor(
        private readonly uploadsService: SsoDataUploadsService,
        private readonly sessionAuthService: SessionAuthService,
    ) { }

    @Post('bulk-urn')
    @UseInterceptors(FileInterceptor('file'))
    async bulkUrn(@UploadedFile() file: Express.Multer.File, @Req() req: Request) {
        await this.sessionAuthService.validateSSO(req, SSO_ROLES.SSE);
        return this.uploadsService.bulkUrn(file);
    }

    @Post('iii-status')
    @UseInterceptors(FileInterceptor('file'))
    async iiiStatus(@UploadedFile() file: Express.Multer.File, @Req() req: Request) {
        await this.sessionAuthService.validateSSO(req, SSO_ROLES.LE);
        return this.uploadsService.iiiStatus(file);
    }

    @Post('cor')
    @UseInterceptors(FileInterceptor('file'))
    async cor(@UploadedFile() file: Express.Multer.File, @Req() req: Request) {
        await this.sessionAuthService.validateSSO(req, SSO_ROLES.LE);
        return this.uploadsService.cor(file);
    }

    @Post('fresh-training')
    @UseInterceptors(FileInterceptor('file'))
    async freshTraining(@UploadedFile() file: Express.Multer.File, @Req() req: Request) {
        await this.sessionAuthService.validateSSO(req, SSO_ROLES.LE);
        return this.uploadsService.freshTraining(file);
    }

    @Post('renewal-training')
    @UseInterceptors(FileInterceptor('file'))
    async renewalTraining(@UploadedFile() file: Express.Multer.File, @Req() req: Request) {
        await this.sessionAuthService.validateSSO(req, SSO_ROLES.LE);
        return this.uploadsService.renewalTraining(file);
    }

    @Post('exam-centers-update')
    @UseInterceptors(FileInterceptor('file'))
    async examCenters(@UploadedFile() file: Express.Multer.File, @Req() req: Request) {
        await this.sessionAuthService.validateSSO(req, [SSO_ROLES.LE, SSO_ROLES.SSE]);
        return this.uploadsService.examCenters(file);
    }

    @Post('sso/examinations/bulk-upload')
    @UseInterceptors(FileInterceptor('file'))
    async bulkUploadExamRequests(
        @Req() req: Request,
        @UploadedFile() file: Express.Multer.File,
    ) {
        const ssoUser = await this.sessionAuthService.validateSSO(req);

        if (!file) {
            throw new BadRequestException('Please select a file.');
        }

        const response = await this.uploadsService.bulkSpExamRequest(
            file,
            ssoUser,
        );

        return {
            success: true,
            message: 'Bulk examination request file processed successfully.',
            data: response,
        };
    }

    @Post('bulk-batch')
    @UseInterceptors(FileInterceptor('file'))
    async bulkBatch(
        @UploadedFile() file: Express.Multer.File,
        @Req() req: Request,
    ) {
        const ssoUser = await this.sessionAuthService.validateSSO(req);

        if (!file) {
            throw new BadRequestException('Please select a file.');
        }

        const response = await this.uploadsService.bulkBatch(file, ssoUser);

        return {
            success: true,
            message: 'Bulk Batch ID upload processed successfully.',
            data: response,
        };
    }

}
