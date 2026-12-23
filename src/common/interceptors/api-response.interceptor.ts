import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  InternalServerErrorException,
  StreamableFile
} from '@nestjs/common';

import { Observable, map } from 'rxjs';
import type { ApiResponse } from '../interfaces/api-response.interface.js';

function isApiResponse(value: unknown): value is ApiResponse {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const response = value as Record<string, unknown>;

  return (
    typeof response.success === 'boolean' &&
    typeof response.message === 'string' &&
    Object.prototype.hasOwnProperty.call(response, 'data')
  );
}

@Injectable()
export class ApiResponseInterceptor implements NestInterceptor {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    return next.handle().pipe(
      map((response) => {
        if (response instanceof StreamableFile) {
          return response;
        }
        if (
          !response ||
          typeof response.success !== "boolean" ||
          typeof response.message !== "string" ||
          !Object.prototype.hasOwnProperty.call(response, "data")
        ) {
          throw new InternalServerErrorException(
            "Invalid API response format. Expected success, message and data.",
          );
        }

        return response;
      }),
    );
  }
}