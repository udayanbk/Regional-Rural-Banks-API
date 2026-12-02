import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { SsoAuthModule } from '../auth/sso/sso-auth.module.js';
import { SessionAuthService } from './services/session-auth.service.js';

@Module({
  imports: [AuthModule, SsoAuthModule],
  providers: [SessionAuthService],
  exports: [SessionAuthService],
})
export class CommonModule {}