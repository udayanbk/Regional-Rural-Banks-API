import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  StreamableFile,
} from '@nestjs/common';
import type { Request } from 'express';
import { CreateSpApplicationDto } from './dto/create-sp-application.dto.js';
import { UpdateSpApplicationDetailsDto } from './dto/update-sp-application-details.dto.js';
import { SpApplicationsService } from './sp-applications.service.js';
import { SpApplicationPdfService } from './sp-application-pdf.service.js';
import { DocumentsService } from './documents/documents.service.js';
import { SessionAuthService } from '../common/services/session-auth.service.js';
import { SSO_URN_BATCH_ID_ROLES } from '../common/constants/roles.constant.js';
import { GenerateUrnDto } from './dto/generate-urn.dto.js';

@Controller('sp-applications')
export class SpApplicationsController {
  constructor(
    private readonly spApplicationsService: SpApplicationsService,
    private readonly spApplicationPdfService: SpApplicationPdfService,
    private readonly documentsService: DocumentsService,
    private readonly sessionAuthService: SessionAuthService

  ) { }

  @Post()
  async create(
    @Body() dto: CreateSpApplicationDto,
    @Req() req: Request,
  ) {
    const rrbUser = await this.sessionAuthService.validateRRB(req);
    return this.spApplicationsService.create(
      dto,
      rrbUser.id,
      rrbUser.bankId,
    );
  }


  @Get('me')
  async getMyApplication(
    @Req() req: Request,
  ) {
    const rrbUser = await this.sessionAuthService.validateRRB(req);
    return this.spApplicationsService.getMyApplication(
      rrbUser.id,
    );
  }

  @Patch(':id/primary')
  async updatePrimary(
    @Param('id', ParseIntPipe) applicationId: number,
    @Req() req: Request,
    @Body() dto: CreateSpApplicationDto,
  ) {
    const rrbUser = await this.sessionAuthService.validateRRB(req);
    return this.spApplicationsService.updatePrimary(
      applicationId,
      dto,
      rrbUser.id,
      rrbUser.bankId,
    );
  }

  @Patch(':id/details')
  async updateDetails(
    @Param('id', ParseIntPipe) applicationId: number,
    @Req() req: Request,
    @Body() dto: UpdateSpApplicationDetailsDto,
  ) {
    const rrbUser = await this.sessionAuthService.validateRRB(req);

    return this.spApplicationsService.updateDetails(
      applicationId,
      dto,
      rrbUser.id,
    );
  }

  @Post(':id/submit')
  async submitApplication(
    @Param('id', ParseIntPipe) applicationId: number,
    @Req() req: Request,

  ) {
    const rrbUser = await this.sessionAuthService.validateRRB(req);
    return this.spApplicationsService.submitApplication(
      applicationId,
      rrbUser.id,
      rrbUser.employeeId,
    );
  }

  @Get()
  async getApplications(
    @Req() req: Request,
    @Query()
    query: {
      applicationNumber?: string;
      employeeId?: string;
      status?: string;
    },
  ) {
    console.log("api-starts-----------------------------------")
    const ssoUser = await this.sessionAuthService.validateSSO(req);
    const result = await this.spApplicationsService.getApplications(
      query,
      ssoUser.role,
    );
    return {
      ...result,
      userRole: ssoUser.role,
    };
  }

  @Get(":id/sp-pdf")
  async downloadApplicationPdf(
    @Param("id", ParseIntPipe) id: number,
    @Req() req: Request,
  ): Promise<StreamableFile> {
    await this.sessionAuthService.validateSSO(req);
    const result = await this.spApplicationPdfService.generate(id);
    return new StreamableFile(result.buffer, {
      type: "application/pdf",
      disposition: `attachment; filename="${result.fileName}"`,
    });
  }

  @Get(':id/sp-documents/zip')
  async downloadDocumentsZip(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
  ): Promise<StreamableFile> {
    await this.sessionAuthService.validateSSO(req);
    const { archive, fileName } = await this.documentsService.generateDocumentsZip(id);
    return new StreamableFile(archive, {
      type: 'application/zip',
      disposition: `attachment; filename="${fileName}"`,
    });
  }

  @Get(":id/sp-documents/pdf")
  async downloadDocumentsPdf(
    @Param("id", ParseIntPipe) id: number,
    @Req() req: Request,
  ): Promise<StreamableFile> {
    await this.sessionAuthService.validateSSO(req);
    const buffer = await this.documentsService.generateDocumentsPdf(id);
    return new StreamableFile(buffer, {
      type: "application/pdf",
      disposition: `attachment; filename="application_${id}_documents.pdf"`,
    });
  }

  @Get(":id/pdf-with-kyc")
  async downloadSpFormWithKyc(
    @Param("id", ParseIntPipe) id: number,
    @Req() req: Request,
  ): Promise<StreamableFile> {
    await this.sessionAuthService.validateSSO(req);
    const result = await this.spApplicationPdfService.generateWithKyc(id);
    return new StreamableFile(result.buffer, {
      type: "application/pdf",
      disposition: `attachment; filename="${result.fileName}"`,
    });
  }

  @Get('discrepancies')
  async getDiscrepancyReasons(
    @Req() req: Request,
  ) {
    const ssoUser = await this.sessionAuthService.validateSSO(req);
    if (ssoUser.role !== "LICENSING_EXECUTIVE") {
      throw new ForbiddenException('You are not authorized to perform this action.');
    }
    return this.spApplicationsService.getDiscrepancyReasons();
  }

  @Post(':id/discrepancy')
  async raiseDiscrepancy(
    @Param('id', ParseIntPipe) applicationId: number,
    @Req() req: Request,
    @Body()
    body: {
      discrepancyIds: number[];
      otherRemarks?: string;
    },
  ) {
    const ssoUser = await this.sessionAuthService.validateSSO(req);
    if (ssoUser.role !== "LICENSING_EXECUTIVE") {
      throw new ForbiddenException('You are not authorized to perform this action.');
    }
    return this.spApplicationsService.raiseDiscrepancy(
      applicationId,
      ssoUser.id,
      body,
    );
  }

  @Patch(":id/approve")
  async approveApplication(
    @Param("id", ParseIntPipe) id: number,
    @Req() req: Request,
  ) {
    const ssoUser = await this.sessionAuthService.validateSSO(req);
    if (ssoUser.role !== "LICENSING_EXECUTIVE") {
      throw new ForbiddenException('You are not authorized to perform this action.');
    }
    return this.spApplicationsService.approveApplication(id);
  }

  @Patch(':id/primary/sso')
  async updatePrimaryBySso(
    @Param('id', ParseIntPipe) applicationId: number,
    @Req() req: Request,
    @Body() dto: CreateSpApplicationDto,
  ) {
    const ssoUser = await this.sessionAuthService.validateSSO(req);
    if (!['SALES_OPERATIONS_EXECUTIVE', 'REGIONAL_MANAGER'].includes(ssoUser.role)) {
      throw new ForbiddenException('You are not authorized to edit this application.');
    }
    return this.spApplicationsService.updatePrimaryBySso(
      applicationId,
      dto,
    );
  }

  @Get(':id/sso-edit')
  async getApplicationForSsoEdit(
    @Param('id', ParseIntPipe) applicationId: number,
    @Req() req: Request,
  ) {
    const ssoUser = await this.sessionAuthService.validateSSO(req);
    if (!['SALES_OPERATIONS_EXECUTIVE', 'REGIONAL_MANAGER'].includes(ssoUser.role)) {
      throw new ForbiddenException('You are not authorized to edit this application.');
    }
    return this.spApplicationsService.getApplicationForSsoEdit(
      applicationId,
    );
  }

  @Get(':id/sso-branches/search')
  async searchBranchesForSsoEdit(
    @Param('id', ParseIntPipe) applicationId: number,
    @Query('q') searchTerm: string,
    @Req() req: Request,
  ) {
    await this.sessionAuthService.validateSSO(req);
    return this.spApplicationsService.searchBranchesForSsoEdit(
      applicationId,
      searchTerm ?? '',
    );
  }

  @Patch(':id/details/sso')
  async updateDetailsBySso(
    @Param('id', ParseIntPipe) applicationId: number,
    @Req() req: Request,
    @Body() dto: UpdateSpApplicationDetailsDto,
  ) {
    const ssoUser = await this.sessionAuthService.validateSSO(req);
    if (!['SALES_OPERATIONS_EXECUTIVE', 'REGIONAL_MANAGER'].includes(ssoUser.role)) {
      throw new ForbiddenException('You are not authorized to edit this application.');
    }
    return this.spApplicationsService.updateDetailsBySso(
      applicationId,
      dto,
    );
  }

  @Post(':id/submit/sso')
  async submitApplicationBySso(
    @Param('id', ParseIntPipe) applicationId: number,
    @Req() req: Request,
  ) {
    const ssoUser = await this.sessionAuthService.validateSSO(req);
    if (!['SALES_OPERATIONS_EXECUTIVE', 'REGIONAL_MANAGER'].includes(ssoUser.role)) {
      throw new ForbiddenException('You are not authorized to edit this application.');
    }
    return this.spApplicationsService.submitApplicationBySso(applicationId);
  }

  @Post('generate-urn')
  async generateURN(
    @Req() req: Request,
    @Body() body: GenerateUrnDto,
  ) {
    console.log("body", body)
    const ssoUser = await this.sessionAuthService.validateSSO(req);
    if (!SSO_URN_BATCH_ID_ROLES.includes(ssoUser.role)) {
      throw new ForbiddenException('You are not authorized to generate URN.');
    }

    return this.spApplicationsService.generateSPUrn(body, ssoUser.id);
  }
}
