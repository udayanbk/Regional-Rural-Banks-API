import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UnauthorizedException,
} from '@nestjs/common';

import { AuthService } from '../auth/auth.service.js';
import { CreateSpApplicationDto } from './dto/create-sp-application.dto.js';
import { UpdateSpApplicationDetailsDto } from './dto/update-sp-application-details.dto.js';
import { SpApplicationsService } from './sp-applications.service.js';

@Controller('sp-applications')
export class SpApplicationsController {
  constructor(
    private readonly authService: AuthService,
    private readonly spApplicationsService: SpApplicationsService,
  ) {}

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


}
