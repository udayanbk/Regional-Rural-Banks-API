import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UnauthorizedException,
  StreamableFile,
  InternalServerErrorException,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { AuthService } from '../auth/auth.service.js';
import { CreateSpApplicationDto } from './dto/create-sp-application.dto.js';
import { UpdateSpApplicationDetailsDto } from './dto/update-sp-application-details.dto.js';
import { SpApplicationsService } from './sp-applications.service.js';
import { SsoAuthService } from '../auth/sso/sso-auth.service.js';
import { SpApplicationPdfService } from './sp-application-pdf.service.js';
import { DocumentsService } from './documents/documents.service.js';

@Controller('sp-applications')
export class SpApplicationsController {
  constructor(
    private readonly authService: AuthService,
    private readonly spApplicationsService: SpApplicationsService,
    private readonly ssoAuthService: SsoAuthService,
    private readonly spApplicationPdfService: SpApplicationPdfService,
    private readonly documentsService: DocumentsService,

  ) { }

  private getCookieValue(
    cookieHeader: string | undefined,
    cookieName: string,
  ): string | null {
    if (!cookieHeader) {
      return null;
    }

    const cookie = cookieHeader
      .split(';')
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${cookieName}=`));

    if (!cookie) {
      return null;
    }

    return cookie.substring(cookieName.length + 1) || null;
  }

  private getSsoSessionToken(cookieHeader?: string): string | null {
    if (!cookieHeader) return null;

    const cookie = cookieHeader
      .split(';')
      .map((item) => item.trim())
      .find((item) => item.startsWith('sso_session='));

    if (!cookie) return null;

    return decodeURIComponent(cookie.substring('sso_session='.length));
  }

  // private async validateLicensingExecutive(req: Request) {
  //   const token = this.getSsoSessionToken(req.headers.cookie);

  //   const session = await this.ssoAuthService.getSession(
  //     token ?? undefined,
  //   );

  //   if (!session.authenticated || !session.user) {
  //     throw new UnauthorizedException(
  //       "Your session has expired. Please log in again.",
  //     );
  //   }

  //   if (session.user.role !== "LICENSING_EXECUTIVE") {
  //     throw new ForbiddenException(
  //       "You are not authorized to perform this action.",
  //     );
  //   }

  //   return session.user;
  // }

  private async validateSsoApplicationViewer(req: Request) {
    const token = this.getSsoSessionToken(req.headers.cookie);

    const session = await this.ssoAuthService.getSession(
      token ?? undefined,
    );

    if (!session?.authenticated || !session.user) {
      throw new UnauthorizedException("Your session has expired.");
    }

    const allowedRoles = [
      "LICENSING_EXECUTIVE",
      "SALES_SUPPORT_OFFICER",
      "REGIONAL_MANAGER",
    ];

    if (!allowedRoles.includes(session.user.role)) {
      throw new ForbiddenException("Access denied.");
    }

    return session.user;
  }

  private async validateSsoEditor(req: Request) {
    const sessionToken = this.getSsoSessionToken(req.headers.cookie);

    if (!sessionToken) {
      throw new UnauthorizedException(
        'Your session has expired. Please log in again.',
      );
    }

    const session = await this.ssoAuthService.getSession(sessionToken);

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException(
        'Your session has expired. Please log in again.',
      );
    }

    if (
      !['SALES_SUPPORT_OFFICER', 'REGIONAL_MANAGER'].includes(
        session.user.role,
      )
    ) {
      throw new ForbiddenException(
        'You are not authorized to edit this application.',
      );
    }

    return session.user;
  }

  @Post()
  async create(
    @Headers('cookie') cookieHeader: string | undefined,
    @Body() dto: CreateSpApplicationDto,
  ) {
    // 1. Read the existing authentication session cookie.
    const sessionToken = this.getCookieValue(
      cookieHeader,
      this.authService.getCookieName(),
    );

    // 2. Validate the session.
    const session = await this.authService.getSession(sessionToken);

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException(
        'Your session has expired. Please log in again.',
      );
    }

    // 3. Use authenticated user details, never frontend-supplied IDs.
    return this.spApplicationsService.create(
      dto,
      session.user.id,
      session.user.bankId,
    );
  }


  @Get('me')
  async getMyApplication(
    @Headers('cookie') cookieHeader: string | undefined,
  ) {
    const sessionToken = this.getCookieValue(
      cookieHeader,
      this.authService.getCookieName(),
    );

    const session = await this.authService.getSession(sessionToken);

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException(
        'Your session has expired. Please log in again.',
      );
    }

    return this.spApplicationsService.getMyApplication(
      session.user.id,
    );
  }


  @Patch(':id/primary')
  async updatePrimary(
    @Param('id', ParseIntPipe) applicationId: number,
    @Headers('cookie') cookieHeader: string | undefined,
    @Body() dto: CreateSpApplicationDto,
  ) {
    // 1. Read authentication cookie.
    const sessionToken = this.getCookieValue(
      cookieHeader,
      this.authService.getCookieName(),
    );

    // 2. Validate session.
    const session = await this.authService.getSession(sessionToken);

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException(
        'Your session has expired. Please log in again.',
      );
    }

    // 3. Update the authenticated employee's application.
    return this.spApplicationsService.updatePrimary(
      applicationId,
      dto,
      session.user.id,
      session.user.bankId,
    );
  }


  @Patch(':id/details')
  async updateDetails(
    @Param('id', ParseIntPipe) applicationId: number,
    @Headers('cookie') cookieHeader: string | undefined,
    @Body() dto: UpdateSpApplicationDetailsDto,
  ) {
    const sessionToken = this.getCookieValue(
      cookieHeader,
      this.authService.getCookieName(),
    );

    const session = await this.authService.getSession(sessionToken);

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException(
        'Your session has expired. Please log in again.',
      );
    }

    return this.spApplicationsService.updateDetails(
      applicationId,
      dto,
      session.user.id,
    );
  }

  @Post(':id/submit')
  async submitApplication(
    @Param('id', ParseIntPipe) applicationId: number,
    @Headers('cookie') cookieHeader: string | undefined,
  ) {
    const sessionToken = this.getCookieValue(
      cookieHeader,
      this.authService.getCookieName(),
    );

    const session = await this.authService.getSession(sessionToken);

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException(
        'Your session has expired. Please log in again.',
      );
    }

    return this.spApplicationsService.submitApplication(
      applicationId,
      session.user.id,
    );
  }

  // @Get()
  // async getApplications(
  //   @Headers('cookie') cookieHeader: string | undefined,
  //   @Query('applicationNumber') applicationNumber?: string,
  //   @Query('employeeId') employeeId?: string,
  //   @Query('status') status?: string,
  // ) {
  //   const sessionToken = this.getCookieValue(
  //     cookieHeader,
  //     this.authService.getCookieName(),
  //   );

  //   const session = await this.authService.getSession(sessionToken);

  //   if (!session.authenticated || !session.user) {
  //     throw new UnauthorizedException(
  //       'Your session has expired. Please log in again.',
  //     );
  //   }

  //   return this.spApplicationsService.getApplications({
  //     applicationNumber,
  //     employeeId,
  //     status,
  //   });
  // }

  @Get()
  async getApplications(
    @Req() request: Request,
    @Query()
    query: {
      applicationNumber?: string;
      employeeId?: string;
      status?: string;
    },
  ) {
    const sessionToken = this.getSsoSessionToken(request.headers.cookie);

    const session = await this.ssoAuthService.getSession(
      sessionToken ?? undefined,
    );

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException(
        'Your session has expired. Please log in again.',
      );
    }

    const userRole = session.user.role;

    const allowedRoles = [
      'LICENSING_EXECUTIVE',
      'SALES_SUPPORT_OFFICER',
      'REGIONAL_MANAGER',
    ];

    if (!allowedRoles.includes(userRole)) {
      throw new ForbiddenException(
        'You are not authorized to view SP applications.',
      );
    }

    const result = await this.spApplicationsService.getApplications(
      query,
      userRole,
    );

    return {
      ...result,
      userRole,
    };
  }

  @Get(":id/sp-pdf")
  async downloadApplicationPdf(
    @Param("id", ParseIntPipe) id: number,
    @Req() req: Request,
  ): Promise<StreamableFile> {
    await this.validateSsoApplicationViewer(req);

    const result = await this.spApplicationPdfService.generate(id);

    return new StreamableFile(result.buffer, {
      type: "application/pdf",
      disposition: `attachment; filename="${result.fileName}"`,
    });
  }

  @Get(':id/sp-documents/zip')
  async downloadDocumentsZip(
    @Param('id', ParseIntPipe) id: number,
    // @Headers('cookie') cookieHeader: string,
    @Req() req: Request,
  ): Promise<StreamableFile> {
    // const token = this.getCookieValue(cookieHeader, 'sso_session');

    // if (!token) {
    //   throw new UnauthorizedException('SSO session not found.');
    // }

    // const session = await this.ssoAuthService.getSession(token);

    // if (!session?.authenticated) {
    //   throw new UnauthorizedException('Your session has expired.');
    // }

    // if (session?.user?.role !== 'LICENSING_EXECUTIVE') {
    //   throw new ForbiddenException('Access denied.');
    // }

    await this.validateSsoApplicationViewer(req);
    const { archive, fileName } =
      await this.documentsService.generateDocumentsZip(id);

    return new StreamableFile(archive, {
      type: 'application/zip',
      disposition: `attachment; filename="${fileName}"`,
    });
  }


  @Get(":id/sp-documents/pdf")
  async downloadDocumentsPdf(
    @Param("id", ParseIntPipe) id: number,
    // @Headers("cookie") cookieHeader: string,
    @Req() req: Request,
  ): Promise<StreamableFile> {
    // const token = this.getCookieValue(cookieHeader, "sso_session");

    // if (!token) {
    //   throw new UnauthorizedException("SSO session not found.");
    // }

    // const session = await this.ssoAuthService.getSession(token);

    // if (!session?.authenticated) {
    //   throw new UnauthorizedException("Your session has expired.");
    // }

    // if (session?.user?.role !== "LICENSING_EXECUTIVE") {
    //   throw new ForbiddenException("Access denied.");
    // }

    await this.validateSsoApplicationViewer(req);

    const buffer = await this.documentsService.generateDocumentsPdf(id);

    return new StreamableFile(buffer, {
      type: "application/pdf",
      disposition: `attachment; filename="application_${id}_documents.pdf"`,
    });
  }

  @Get(":id/pdf-with-kyc")
  async downloadSpFormWithKyc(
    @Param("id", ParseIntPipe) id: number,
    // @Headers("cookie") cookieHeader: string,
    @Req() req: Request,
  ): Promise<StreamableFile> {
    // const token = this.getCookieValue(cookieHeader, "sso_session");

    // if (!token) {
    //   throw new UnauthorizedException("SSO session not found.");
    // }

    // const session = await this.ssoAuthService.getSession(token);

    // if (!session?.authenticated) {
    //   throw new UnauthorizedException("Your session has expired.");
    // }

    // if (session?.user?.role !== "LICENSING_EXECUTIVE") {
    //   throw new ForbiddenException("Access denied.");
    // }

    await this.validateSsoApplicationViewer(req);

    const result =
      await this.spApplicationPdfService.generateWithKyc(id);

    return new StreamableFile(result.buffer, {
      type: "application/pdf",
      disposition: `attachment; filename="${result.fileName}"`,
    });
  }

  @Get('discrepancies')
  async getDiscrepancyReasons(
    @Req() request: Request,
  ) {
    const sessionToken = this.getSsoSessionToken(
      request.headers.cookie,
    );

    const session = await this.ssoAuthService.getSession(
      sessionToken ?? undefined,
    );

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException(
        'Your session has expired. Please log in again.',
      );
    }

    if (session.user.role !== 'LICENSING_EXECUTIVE') {
      throw new ForbiddenException(
        'You are not authorized to view discrepancy reasons.',
      );
    }

    return this.spApplicationsService.getDiscrepancyReasons();
  }

  @Post(':id/discrepancy')
  async raiseDiscrepancy(
    @Param('id', ParseIntPipe) applicationId: number,
    @Req() request: Request,
    @Body()
    body: {
      discrepancyIds: number[];
      otherRemarks?: string;
    },
  ) {
    const sessionToken = this.getSsoSessionToken(
      request.headers.cookie,
    );

    const session = await this.ssoAuthService.getSession(
      sessionToken ?? undefined,
    );

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException(
        'Your session has expired. Please log in again.',
      );
    }

    if (session.user.role !== 'LICENSING_EXECUTIVE') {
      throw new ForbiddenException(
        'You are not authorized to raise discrepancies.',
      );
    }

    return this.spApplicationsService.raiseDiscrepancy(
      applicationId,
      session.user.id,
      body,
    );
  }

  @Patch(":id/approve")
  async approveApplication(
    @Param("id", ParseIntPipe) id: number,
    @Req() req: Request,
  ) {
    await this.validateSsoApplicationViewer(req);
    return this.spApplicationsService.approveApplication(id);
  }

  @Patch(':id/primary/sso')
  async updatePrimaryBySso(
    @Param('id', ParseIntPipe) applicationId: number,
    // @Headers('cookie') cookieHeader: string | undefined,
    @Req() req: Request,
    @Body() dto: CreateSpApplicationDto,
  ) {
    // await this.validateSsoEditor(cookieHeader);
    await this.validateSsoEditor(req);
    return this.spApplicationsService.updatePrimaryBySso(
      applicationId,
      dto,
    );
  }

  @Get(':id/sso-edit')
  async getApplicationForSsoEdit(
    @Param('id', ParseIntPipe) applicationId: number,
    // @Headers('cookie') cookieHeader: string | undefined,
    @Req() req: Request,
  ) {
    // await this.validateSsoEditor(cookieHeader);
    await this.validateSsoEditor(req);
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
  await this.validateSsoEditor(req);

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
  await this.validateSsoEditor(req);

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
  await this.validateSsoEditor(req);

  return this.spApplicationsService.submitApplicationBySso(applicationId);
}

}
