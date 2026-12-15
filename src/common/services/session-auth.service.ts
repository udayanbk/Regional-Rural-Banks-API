
import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import type { Request } from 'express';

import { AuthService } from '../../auth/auth.service.js';
import { SsoAuthService } from '../../auth/sso/sso-auth.service.js';
import { getCookieValue } from '../helpers/cookie.helper.js';
import {
  // SSO_EDITOR_ROLES,
  // SSO_URN_BATCH_ID_ROLES,
  SSO_VIEWER_ROLES,
} from '../constants/roles.constant.js';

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
      throw new UnauthorizedException(
        'Your session has expired. Please log in again.',
      );
    }

    return session.user;
  }

  async validateSSO(
    req: Request,
    allowedRoles?: string | string[],
  ) {
    const token = getCookieValue(req.headers.cookie, 'sso_session', true);
    const session = await this.ssoAuthService.getSession(token ?? undefined);

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException(
        'Your session has expired. Please log in again.',
      );
    }

    const user = session.user;

    // Every SSO user must have at least viewer access.
    if (!SSO_VIEWER_ROLES.includes(user.role)) {
      throw new ForbiddenException('Access denied.');
    }

    // If specific roles are supplied, validate against them.
    if (allowedRoles) {
      const roles = Array.isArray(allowedRoles)
        ? allowedRoles
        : [allowedRoles];

      if (!roles.includes(user.role)) {
        throw new ForbiddenException(
          'You are not authorized to perform this action.',
        );
      }
    }

    return user;
  }
}
