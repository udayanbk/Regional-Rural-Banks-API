
import { Module } from '@nestjs/common';
import { EncryptionService } from './encryption.service.js';
import { EncryptionMiddleware } from './encryption.middleware.js';

@Module({
  providers: [
    EncryptionService,
    EncryptionMiddleware,
  ],
  exports: [
    EncryptionService,
  ],
})
export class EncryptionModule {}
