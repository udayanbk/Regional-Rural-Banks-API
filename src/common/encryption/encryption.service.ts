
import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createECDH,
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from 'node:crypto';

export interface EncryptedPayload {
  iv: string;
  data: string;
  tag: string;
}

@Injectable()
export class EncryptionService {
  private readonly privateKey: Buffer;

  constructor(private readonly configService: ConfigService) {
    const key = this.configService.get<string>(
      'ENCRYPTION_PRIVATE_KEY',
    );

    if (!key) {
      throw new Error('ENCRYPTION_PRIVATE_KEY is not configured');
    }

    this.privateKey = Buffer.from(key, 'base64');

    if (this.privateKey.length !== 32) {
      throw new Error('Invalid P-256 private key length');
    }
  }

  deriveKey(clientPublicKey: string): Buffer {
    try {
      const publicKey = Buffer.from(clientPublicKey, 'base64');

      if (publicKey.length !== 65) {
        throw new Error('Invalid public key length');
      }

      const ecdh = createECDH('prime256v1');
      ecdh.setPrivateKey(this.privateKey);

      const sharedSecret = ecdh.computeSecret(publicKey);

      return Buffer.from(
        hkdfSync(
          'sha256',
          sharedSecret,
          Buffer.from('RRB-API-ENCRYPTION-V1'),
          Buffer.from('AES-256-GCM'),
          32,
        ),
      );
    } catch {
      throw new BadRequestException(
        'Invalid encryption public key',
      );
    }
  }

  encrypt(
    value: unknown,
    key: Buffer,
  ): EncryptedPayload {
    const iv = randomBytes(12);

    const cipher = createCipheriv(
      'aes-256-gcm',
      key,
      iv,
    );

    const plaintext = Buffer.from(
      JSON.stringify(value),
      'utf8',
    );

    const encrypted = Buffer.concat([
      cipher.update(plaintext),
      cipher.final(),
    ]);

    return {
      iv: iv.toString('base64'),
      data: encrypted.toString('base64'),
      tag: cipher.getAuthTag().toString('base64'),
    };
  }

  decrypt(
    payload: EncryptedPayload,
    key: Buffer,
  ): unknown {
    try {
      if (
        !payload ||
        typeof payload.iv !== 'string' ||
        typeof payload.data !== 'string' ||
        typeof payload.tag !== 'string'
      ) {
        throw new Error('Invalid encrypted payload');
      }

      const iv = Buffer.from(payload.iv, 'base64');
      const encrypted = Buffer.from(payload.data, 'base64');
      const tag = Buffer.from(payload.tag, 'base64');

      if (
        iv.length !== 12 ||
        tag.length !== 16 ||
        encrypted.length > 10 * 1024 * 1024
      ) {
        throw new Error('Invalid encrypted payload dimensions');
      }

      const decipher = createDecipheriv(
        'aes-256-gcm',
        key,
        iv,
      );

      decipher.setAuthTag(tag);

      const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final(),
      ]);

      return JSON.parse(decrypted.toString('utf8'));
    } catch {
      throw new BadRequestException(
        'Unable to decrypt request payload',
      );
    }
  }
}
