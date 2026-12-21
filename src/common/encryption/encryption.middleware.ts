
import {
  Injectable,
  NestMiddleware,
  BadRequestException,
} from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';
import {
  EncryptionService,
  type EncryptedPayload,
} from './encryption.service.js';

export interface EncryptedRequest extends Request {
  encryptionKey?: Buffer;
}

@Injectable()
export class EncryptionMiddleware implements NestMiddleware {
  constructor(
    private readonly encryptionService: EncryptionService,
  ) {}

  use(
    req: EncryptedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const clientPublicKey = req.header(
        'x-client-public-key',
      );

      // Temporary compatibility during rollout.
      // Requests without the encryption header remain unchanged.
      if (!clientPublicKey) {
        return next();
      }

      const key =
        this.encryptionService.deriveKey(clientPublicKey);

      req.encryptionKey = key;

      if (
        req.body &&
        typeof req.body === 'object' &&
        !Array.isArray(req.body) &&
        Object.prototype.hasOwnProperty.call(
          req.body,
          'payload',
        )
      ) {
        req.body = this.encryptionService.decrypt(
          req.body.payload as EncryptedPayload,
          key,
        );
      } else if (
        req.body &&
        typeof req.body === 'object' &&
        Object.keys(req.body).length > 0
      ) {
        throw new BadRequestException(
          'Encrypted request payload is required',
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  }
}
