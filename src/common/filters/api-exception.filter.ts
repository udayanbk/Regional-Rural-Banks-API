import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";

import type { Request, Response } from "express";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();

    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    // Log full exception details on the backend.
    this.logger.error(
      `${request.method} ${request.originalUrl} - HTTP ${status}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    const exceptionResponse =
      exception instanceof HttpException
        ? exception.getResponse()
        : "Internal server error";

    let message = "Something went wrong";

    if (typeof exceptionResponse === "string") {
      message = exceptionResponse;
    } else if (
      typeof exceptionResponse === "object" &&
      exceptionResponse !== null
    ) {
      const body = exceptionResponse as Record<string, unknown>;

      if (Array.isArray(body.message)) {
        message = body.message.join(", ");
      } else if (typeof body.message === "string") {
        message = body.message;
      }
    }

    // Never expose internal server exception details to clients.
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      message = "Internal server error";
    }

    response.status(status).json({
      success: false,
      message,
      data: null,
    });
  }
}