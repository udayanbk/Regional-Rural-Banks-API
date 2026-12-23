
import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UploadedFile,
  UseInterceptors,
  Body,
  Req,
  UnauthorizedException,
  StreamableFile,
  ForbiddenException,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "../../auth/auth.service.js";
import { SsoAuthService } from "../../auth/sso/sso-auth.service.js";
import { DocumentsService } from "./documents.service.js";
import { DocumentUploadInterceptor } from "./document-upload.interceptor.js";
import { SSO_VIEWER_ROLES } from "../../common/constants/roles.constant.js";
import { apiSuccess } from "../../common/utils/api-response.util.js";

@Controller("sp-applications")
export class DocumentsController {
  constructor(
    private readonly documentsService: DocumentsService,
    private readonly authService: AuthService,
    private readonly ssoAuthService: SsoAuthService,
  ) { }

  private async getAuthenticatedUserId(req: Request): Promise<number> {
    const cookieName = this.authService.getCookieName();
    const cookieHeader = req.headers.cookie ?? "";

    const sessionCookie = cookieHeader
      .split(";")
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith(`${cookieName}=`));

    const token = sessionCookie
      ? decodeURIComponent(sessionCookie.substring(cookieName.length + 1))
      : null;

    if (!token) {
      throw new UnauthorizedException("Authentication required");
    }

    const session = await this.authService.getSession(token);

    if (!session?.authenticated || !session.user?.id) {
      throw new UnauthorizedException("Invalid or expired session");
    }

    return Number(session.user.id);
  }

  private getSsoSessionToken(req: Request): string | null {
    const cookieHeader = req.headers.cookie ?? "";

    const cookie = cookieHeader
      .split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith("sso_session="));

    return cookie
      ? decodeURIComponent(cookie.substring("sso_session=".length))
      : null;
  }

  private async validateSsoApplicationViewer(req: Request) {
    const token = this.getSsoSessionToken(req);

    const session = await this.ssoAuthService.getSession(
      token ?? undefined,
    );

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException(
        "Your session has expired. Please log in again.",
      );
    }

    if (!SSO_VIEWER_ROLES.includes(session.user.role)) {
      throw new ForbiddenException(
        "You are not authorized to view application documents.",
      );
    }

    return session.user;
  }

  private async validateSsoEditor(req: Request) {
    const sessionToken = this.getSsoSessionToken(req);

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
      !['SALES_OPERATIONS_EXECUTIVE', 'REGIONAL_MANAGER'].includes(
        session.user.role,
      )
    ) {
      throw new ForbiddenException(
        'You are not authorized to edit this application.',
      );
    }

    return session.user;
  }

  @Post(":id/documents")
  @UseInterceptors(DocumentUploadInterceptor)
  async uploadDocument(
    @Param("id", ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @Body("documentType") documentType: string,
    @Req() req: Request,
  ) {
    const userId = await this.getAuthenticatedUserId(req);

    const response = await this.documentsService.uploadDocument(
      id,
      userId,
      documentType,
      file,
    );
    return apiSuccess('Document uploaded successfully', response)
  }

  @Get(":id/documents")
  async getDocumentsForRrb(
    @Param("id", ParseIntPipe) id: number,
    @Req() req: Request,
  ) {
    const userId = await this.getAuthenticatedUserId(req);
    const response = await this.documentsService.getDocumentsForRrb(id, userId);
    return apiSuccess('Application documents retrieved successfully', response);
  }

  @Get(":id/documents/sso")
  async getDocuments(
    @Param("id", ParseIntPipe) id: number,
    @Req() req: Request,
  ) {
    const user = await this.validateSsoApplicationViewer(req);
    const response = await this.documentsService.getDocumentsForSso(id);
    return apiSuccess(
      'Application documents retrieved successfully',
      { ...response, userRole: user.role })
  }

  @Get(":id/documents/sso/:documentId/file")
  async getDocumentFileForSso(
    @Param("id", ParseIntPipe) id: number,
    @Param("documentId", ParseIntPipe) documentId: number,
    @Req() req: Request,
  ) {
    await this.validateSsoApplicationViewer(req);
    const document = await this.documentsService.getDocumentFileForSso(
      id,
      documentId,
    );
    const safeFileName = document.fileName.replace(/["\r\n]/g, "_");
    return new StreamableFile(document.buffer, {
      type: document.mimeType,
      disposition: `inline; filename="${safeFileName}"`,
    });
  }


  @Post(":id/documents/sso")
  @UseInterceptors(DocumentUploadInterceptor)
  async uploadDocumentForSso(
    @Param("id", ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @Body("documentType") documentType: string,
    @Req() req: Request,
  ) {
    await this.validateSsoEditor(req);
    return this.documentsService.uploadDocumentForSso(
      id,
      documentType,
      file,
    );
  }

}
