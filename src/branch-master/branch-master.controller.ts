
import {
  Controller,
  Get,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Express } from 'express';
import { BranchMasterService } from './branch-master.service.js';
import { apiSuccess } from '../common/utils/api-response.util.js';

@Controller('branch-master')
export class BranchMasterController {
  constructor(
    private readonly branchMasterService: BranchMasterService,
  ) { }

  @Post('upload-rrb-mapping')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  async uploadRrbMapping(@UploadedFile() file: Express.Multer.File) {
    const response = await this.branchMasterService.uploadRrbMapping(file);

    return apiSuccess(
      'RRB Bank and Branch Mapping uploaded successfully.',
      response,
    );
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  async upload(@UploadedFile() file: Express.Multer.File) {
    const response = await this.branchMasterService.upload(file);
    return apiSuccess('Bank and Branch Master uploaded successfully.', response)
  }

  @Get('statistics')
  async getStatistics() {
    const response = await this.branchMasterService.getStatistics();
    return apiSuccess('Statistics', response)
  }

  @Get('search')
  async searchBranches(@Query('q') query: string) {
    const response = await this.branchMasterService.searchBranches(query);
    return apiSuccess('Search Branches', response)
  }
}
