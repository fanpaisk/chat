import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Request, Response } from "express";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    const isHttpException = exception instanceof HttpException;
    const status = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse = isHttpException ? exception.getResponse() : null;
    let message = "Internal server error";
    let code = "INTERNAL_ERROR";

    if (typeof exceptionResponse === "string") {
      message = exceptionResponse;
    } else if (
      exceptionResponse &&
      typeof exceptionResponse === "object" &&
      "message" in exceptionResponse
    ) {
      const maybeMessage = (exceptionResponse as { message?: string | string[] }).message;
      message = Array.isArray(maybeMessage) ? maybeMessage.join(", ") : maybeMessage ?? message;

      const maybeCode = (exceptionResponse as { code?: string }).code;
      if (typeof maybeCode === "string" && maybeCode.trim()) {
        code = maybeCode;
      }
    } else if (exception instanceof Error) {
      message = exception.message;
    }

    if (code === "INTERNAL_ERROR") {
      switch (status) {
        case HttpStatus.BAD_REQUEST:
          code = "BAD_REQUEST";
          break;
        case HttpStatus.UNAUTHORIZED:
          code = "UNAUTHORIZED";
          break;
        case HttpStatus.FORBIDDEN:
          code = "FORBIDDEN";
          break;
        case HttpStatus.NOT_FOUND:
          code = "NOT_FOUND";
          break;
        case HttpStatus.TOO_MANY_REQUESTS:
          code = "TOO_MANY_REQUESTS";
          break;
        default:
          code = status >= 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR";
      }
    }

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      console.error("[HttpExceptionFilter]", {
        status,
        path: request.url,
        method: request.method,
        message,
        stack: exception instanceof Error ? exception.stack : undefined,
      });
    }

    response.status(status).json({
      success: false,
      code,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}