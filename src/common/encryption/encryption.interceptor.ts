
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { map, Observable } from 'rxjs';
import type { EncryptedRequest } from './encryption.middleware.js';
import { EncryptionService } from './encryption.service.js';

@Injectable()
export class EncryptionInterceptor
  implements NestInterceptor
{
  constructor(
    private readonly encryptionService: EncryptionService,
  ) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    const request = context
      .switchToHttp()
      .getRequest<EncryptedRequest>();

    const key = request.encryptionKey;

    if (!key) {
      return next.handle();
    }

    return next.handle().pipe(
      map((data) => {
        if (data === undefined || data === null) {
          return data;
        }

        return {
          response: this.encryptionService.encrypt(
            data,
            key,
          ),
        };
      }),
    );
  }
}
