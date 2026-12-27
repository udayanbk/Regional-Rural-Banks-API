
import {
  Controller,
  Post,
  Get,
  Query,
  UploadedFile,
  UseInterceptors,
  Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Express, Request } from 'express';
import { RrbUsersService } from './rrb-users.service.js';
import { apiSuccess } from '../common/utils/api-response.util.js';
import { SessionAuthService } from '../common/services/session-auth.service.js';

@Controller('rrb-users')
export class RrbUsersController {
  constructor(
    private readonly sessionAuthService: SessionAuthService,
    private readonly rrbUsersService: RrbUsersService
  ) { }

  @Post('upload/bank-branches')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  async uploadBankBranches(@UploadedFile() file?: Express.Multer.File) {
    const response = await this.rrbUsersService.uploadBankBranches(file);
    return apiSuccess('Bank and Branch Master uploaded successfully', response)
  }

  @Post('upload/users')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  async uploadUsers(@UploadedFile() file?: Express.Multer.File) {
    const response = await this.rrbUsersService.uploadUsers(file);
    return apiSuccess('RRB Users Excel upload completed.', response)
  }

  @Get('statistics')
  async getStatistics() {
    const response = await this.rrbUsersService.getStatistics();
    return apiSuccess("Statistics", response)
  }

  @Get('search')
  async searchUsers(@Query('q') query: string) {
    const response = await this.rrbUsersService.searchUsers(query);
    return apiSuccess('Search SP Users', response)
  }

  @Get('milestones')
  async getMilestones(@Req() req: Request) {
    const rrbUser = await this.sessionAuthService.validateRRB(req);

    const result = await this.rrbUsersService.getMilestones(
      rrbUser.id,
    );

    return apiSuccess('Milestones fetched successfully', result);
  }
}
