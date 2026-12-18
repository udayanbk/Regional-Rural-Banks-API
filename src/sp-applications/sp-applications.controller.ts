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
import { SSO_ROLES, SSO_URN_BATCH_ID_ROLES } from '../common/constants/roles.constant.js';
import { GenerateUrnDto } from './dto/generate-urn.dto.js';
import { TrainingUpdateDto } from './dto/training.dto.js';
import { SubmitSpExamRequestDto } from './dto/submit-sp-exam-request.dto.js';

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
    const ssoUser = await this.sessionAuthService.validateSSO(req);

    // An SOE must have an assigned bank.
    if (ssoUser.role === SSO_ROLES.SOE && !ssoUser.bankId) {
      throw new ForbiddenException(
        'No bank is assigned to this Sales Operations Executive.',
      );
    }

    const result = await this.spApplicationsService.getApplications(
      query,
      ssoUser.role,
      ssoUser.bankId,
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
    await this.sessionAuthService.validateSSO(req, SSO_ROLES.LE);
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
    const ssoUser = await this.sessionAuthService.validateSSO(req, SSO_ROLES.LE);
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
    const ssoUser = await this.sessionAuthService.validateSSO(req, SSO_ROLES.LE);
    return this.spApplicationsService.approveApplication(id);
  }

  @Patch(':id/primary/sso')
  async updatePrimaryBySso(
    @Param('id', ParseIntPipe) applicationId: number,
    @Req() req: Request,
    @Body() dto: CreateSpApplicationDto,
  ) {
    await this.sessionAuthService.validateSSO(req, [SSO_ROLES.SOE, SSO_ROLES.RM]);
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
    await this.sessionAuthService.validateSSO(req, [SSO_ROLES.SOE, SSO_ROLES.RM]);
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
    await this.sessionAuthService.validateSSO(req, [SSO_ROLES.SOE, SSO_ROLES.RM]);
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
    await this.sessionAuthService.validateSSO(req, [SSO_ROLES.SOE, SSO_ROLES.RM]);
    return this.spApplicationsService.submitApplicationBySso(applicationId);
  }

  @Post('generate-urn')
  async generateURN(
    @Req() req: Request,
    @Body() body: GenerateUrnDto,
  ) {
    console.log("body", body)
    const ssoUser = await this.sessionAuthService.validateSSO(req, SSO_ROLES.SSE);
    return this.spApplicationsService.generateSPUrn(body, ssoUser.id);
  }

  @Post('sso/update-sp-training')
  async updateSPTraining(
    @Req() req: Request,
    @Body() body: TrainingUpdateDto,
  ) {
    const ssoUser = await this.sessionAuthService.validateSSO(req, SSO_ROLES.LE);
    const response = this.spApplicationsService.ssoUpdateSpTraining(body);
    return {
      success: true,
      message: "Training updated successfully.",
      data: response,
    };
  }

  @Get('/sp/training')
  async getSpTrainingData(@Req() req: Request) {
    const rrbUser = await this.sessionAuthService.validateRRB(req);

    const response = await this.spApplicationsService.getSpTrainingDetails(
      rrbUser.id,
    );

    return {
      success: true,
      message: 'SP Training data fetched.',
      data: response,
    };
  }

  @Get('sp/examination')
  async getSpExaminationData(@Req() req: Request) {
    const rrbUser = await this.sessionAuthService.validateRRB(req);

    const response = await this.spApplicationsService.getSpExaminationDetails(
      rrbUser.id,
    );

    return {
      success: true,
      message: 'SP Examination data fetched.',
      data: response,
    };
  }


  @Post('sp/examination/request')
  async submitSpExamRequest(
    @Req() req: Request,
    @Body() body: SubmitSpExamRequestDto,
  ) {
    const rrbUser = await this.sessionAuthService.validateRRB(req);

    const response =
      await this.spApplicationsService.submitSpExaminationRequest(
        rrbUser,
        body,
      );

    return {
      success: true,
      message: 'SP Examination request submitted.',
      data: response,
    };
  }



  @Get('sso/examinations')
  async getSsoExaminationApplications(@Req() req: Request) {
    await this.sessionAuthService.validateSSO(req);

    const response =
      await this.spApplicationsService.getSsoExaminationApplications();

    return {
      success: true,
      message: 'SP examination applications fetched successfully.',
      data: response,
    };
  }

  @Post('sso/examinations/request')
  async submitSsoSpExamRequest(
    @Req() req: Request,
    @Body() body: SubmitSpExamRequestDto,
  ) {
    const ssoUser = await this.sessionAuthService.validateSSO(req);

    const response =
      await this.spApplicationsService.submitSsoSpExaminationRequest(
        ssoUser,
        body,
      );

    return {
      success: true,
      message: 'SP examination request submitted successfully.',
      data: response,
    };
  }

  @Get('details-dropdown')
  async getDetailsSpPageDropdown(@Req() req: Request) {
    await this.sessionAuthService.validateRRB(req);
    const response = await this.spApplicationsService.getDetailsPageDropdown();
    return {
      success: true,
      message: 'SP details dropdown fetched successfully.',
      data: response,
    };
  }

  @Get('sso/details-dropdown')
  async getDetailsSsoPageDropdown(@Req() req: Request) {
    await this.sessionAuthService.validateSSO(req);
    const response = await this.spApplicationsService.getDetailsPageDropdown();
    return {
      success: true,
      message: 'SP details dropdown fetched successfully.',
      data: response,
    };
  }
}
