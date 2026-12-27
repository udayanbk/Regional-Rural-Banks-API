import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { createCipheriv, createDecipheriv } from 'crypto';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  private devapiToken: string | null = null;
  private devapiTokenExpiresAt = 0;

  constructor(private readonly configService: ConfigService) {
    this.logger.log('Scheduler module initialized');
  }

  private getDevapiConfig() {
    const hostname = this.configService.get<string>('DEVAPI_HOSTNAME');
    const clientId = this.configService.get<string>('DEVAPI_CLIENT_ID');
    const clientSecret = this.configService.get<string>('DEVAPI_CLIENT_SECRET');

    if (!hostname || !clientId || !clientSecret) {
      throw new Error('DevAPI configuration is incomplete');
    }

    return { hostname, clientId, clientSecret };
  }

  private async getDevapiToken(): Promise<string> {
    const { hostname, clientId, clientSecret } = this.getDevapiConfig();

    if (this.devapiToken && Date.now() < this.devapiTokenExpiresAt - 30000) {
      return this.devapiToken;
    }

    const tokenPath = this.configService.get<string>('DEVAPI_TOKEN_PATH');
    const response = await fetch(`${hostname}${tokenPath}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-IBM-Client-Id': clientId,
        'X-IBM-Client-Secret': clientSecret,
      },
    });

    if (!response.ok) {
      throw new Error(`DevAPI token request failed: HTTP ${response.status}`);
    }

    const body = await response.json() as { accessToken?: string };

    if (!body.accessToken) {
      throw new Error('DevAPI access token missing');
    }

    const tokenParts = body.accessToken.split('.');
    if (tokenParts.length !== 3) {
      throw new Error('Invalid DevAPI access token');
    }

    const payload = JSON.parse(
      Buffer.from(tokenParts[1], 'base64url').toString('utf8'),
    );

    const expiresAt = Number(payload.exp) * 1000;

    if (!Number.isFinite(expiresAt)) {
      throw new Error('Invalid DevAPI token expiry');
    }

    this.devapiToken = body.accessToken;
    this.devapiTokenExpiresAt = expiresAt;

    return this.devapiToken;
  }

  private encryptDevapiPayload(payload: unknown): string {
    const key = this.configService.get<string>('DEVAPI_KEY');
    const iv = this.configService.get<string>('DEVAPI_IV');

    if (!key || !iv) {
      throw new Error('DevAPI encryption configuration is incomplete');
    }

    const cipher = createCipheriv(
      'aes-256-gcm',
      Buffer.from(key, 'utf8'),
      Buffer.from(iv, 'utf8'),
    );

    const encrypted = Buffer.concat([
      cipher.update(JSON.stringify(payload), 'utf8'),
      cipher.final(),
    ]);

    return Buffer.concat([
      encrypted,
      cipher.getAuthTag(),
    ]).toString('base64');
  }

  private decryptDevapiResponse(ciphertext: string): unknown {
    const key = this.configService.get<string>('DEVAPI_KEY');
    const iv = this.configService.get<string>('DEVAPI_IV');

    if (!key || !iv || !ciphertext) {
      throw new Error('DevAPI decryption configuration or ciphertext missing');
    }

    const decoded = Buffer.from(ciphertext, 'base64');

    if (decoded.length <= 16) {
      throw new Error('Invalid DevAPI encrypted response');
    }

    const decipher = createDecipheriv(
      'aes-256-gcm',
      Buffer.from(key, 'utf8'),
      Buffer.from(iv, 'utf8'),
    );

    decipher.setAuthTag(decoded.subarray(-16));

    const decrypted = Buffer.concat([
      decipher.update(decoded.subarray(0, -16)),
      decipher.final(),
    ]);

    return JSON.parse(decrypted.toString('utf8'));
  }

  private async fetchHrmsData(): Promise<unknown> {
  const { hostname } = this.getDevapiConfig();

  const token = await this.getDevapiToken();

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const formattedDate = [
    yesterday.getDate().toString().padStart(2, '0'),
    (yesterday.getMonth() + 1).toString().padStart(2, '0'),
    yesterday.getFullYear(),
  ].join('-');

  const payload = {
    source: 'NIVARAN',
    fromDateTime: `${formattedDate} 2.00.00.00 AM`,
    toDateTime: `${formattedDate} 11.59.59.00 PM`,
    employee_id: '',
  };

  const encryptedPayload = this.encryptDevapiPayload(payload);

  const apiPath = this.configService.get<string>('HRMS_API_PATH');

  const response = await fetch(`${hostname}${apiPath}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ciphertext: encryptedPayload,
    }),
  });

  if (!response.ok) {
    throw new Error(`HRMS API request failed: HTTP ${response.status}`);
  }

  const responseData = await response.json() as {
    ciphertext?: string;
  };

  if (!responseData.ciphertext) {
    throw new Error('HRMS API returned no ciphertext');
  }

  return this.decryptDevapiResponse(responseData.ciphertext);
}


  @Cron('* * * * *', {
  // @Cron('0 4 * * *', {
    name: 'hrms-user-sync',
    timeZone: 'Asia/Kolkata',
  })
  async handleHrmsUserSync() {
    this.logger.log('HRMS user sync scheduler started');

    try {
      // HRMS sync implementation
    } catch (error) {
      this.logger.error(
        'HRMS user sync failed',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}