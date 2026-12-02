import { Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import type { Request } from 'express';

import { AuthService } from '../../auth/auth.service.js';
import { SsoAuthService } from '../../auth/sso/sso-auth.service.js';
import { getCookieValue } from '../helpers/cookie.helper.js';

const SSO_VIEWER_ROLES = [
  'LICENSING_EXECUTIVE',
  'SALES_SUPPORT_OFFICER',
  'REGIONAL_MANAGER',
];

const SSO_EDITOR_ROLES = [
  'SALES_SUPPORT_OFFICER',
  'REGIONAL_MANAGER',
];

@Injectable()
export class SessionAuthService {
  constructor(
    private readonly authService: AuthService,
    private readonly ssoAuthService: SsoAuthService,
  ) {}

  async validateRRB(req: Request) {
    const token = getCookieValue(req.headers.cookie, 'rrb_session', true);
    const session = await this.authService.getSession(token);

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException('Your session has expired. Please log in again.');
    }

    return session.user;
  }

  async validateSSO(req: Request) {
    const token = getCookieValue(req.headers.cookie, 'sso_session', true);
    const session = await this.ssoAuthService.getSession(token ?? undefined);

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException('Your session has expired. Please log in again.');
    }

    if (!SSO_VIEWER_ROLES.includes(session.user.role)) {
      throw new ForbiddenException('Access denied.');
    }

    return session.user;
  }

  async validateSSOEditor(req: Request) {
    const user = await this.validateSSO(req);

    if (!SSO_EDITOR_ROLES.includes(user.role)) {
      throw new ForbiddenException('You are not authorized to edit this application.');
    }

    return user;
  }

  async validateSSOLicensingExecutive(req: Request) {
    const user = await this.validateSSO(req);

    if (user.role !== 'LICENSING_EXECUTIVE') {
      throw new ForbiddenException('You are not authorized to perform this action.');
    }

    return user;
  }

  async validateSSOSalesSupportOfficer(req: Request) {
  const user = await this.validateSSO(req);

  if (user.role !== "SALES_SUPPORT_OFFICER") {
    throw new ForbiddenException(
      "Only Sales Support Officers can manage RRB registrations.",
    );
  }

  return user;
}
}