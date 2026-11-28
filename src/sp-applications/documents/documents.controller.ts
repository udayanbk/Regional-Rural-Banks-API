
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
} from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "../../auth/auth.service.js";
import { DocumentsService } from "./documents.service.js";
import { DocumentUploadInterceptor } from "./document-upload.interceptor.js";

@Controller("sp-applications")
export class DocumentsController {
  constructor(
    private readonly documentsService: DocumentsService,
    private readonly authService: AuthService,
  ) {}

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

  @Post(":id/documents")
  @UseInterceptors(DocumentUploadInterceptor)
  async uploadDocument(
    @Param("id", ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @Body("documentType") documentType: string,
    @Req() req: Request,
  ) {
    const userId = await this.getAuthenticatedUserId(req);

    return this.documentsService.uploadDocument(
      id,
      userId,
      documentType,
      file,
    );
  }

  @Get(":id/documents")
  async getDocuments(
    @Param("id", ParseIntPipe) id: number,
    @Req() req: Request,
  ) {
    const userId = await this.getAuthenticatedUserId(req);

    return this.documentsService.getDocuments(id, userId);
  }
}
