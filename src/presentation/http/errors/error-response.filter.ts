import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { DomainError } from '../../../domain/shared/domain-error';
import {
  EmailAlreadyTakenError,
  InvalidCredentialsError,
  InvalidUserDataError,
  UsernameAlreadyTakenError,
} from '../../../domain/user/errors';

/** The single error body of the API: { error: { code, message } }. */
export interface ErrorBody {
  error: { code: string; message: string };
}

interface HttpError {
  status: number;
  code: string;
  message: string;
}

type DomainErrorClass = abstract new (...args: never[]) => DomainError;

const DOMAIN_ERRORS: ReadonlyArray<[DomainErrorClass, number, string]> = [
  [InvalidUserDataError, HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR'],
  [EmailAlreadyTakenError, HttpStatus.CONFLICT, 'EMAIL_TAKEN'],
  [UsernameAlreadyTakenError, HttpStatus.CONFLICT, 'USERNAME_TAKEN'],
  [InvalidCredentialsError, HttpStatus.UNAUTHORIZED, 'INVALID_CREDENTIALS'],
];

const INTERNAL_ERROR: HttpError = {
  status: HttpStatus.INTERNAL_SERVER_ERROR,
  code: 'INTERNAL_ERROR',
  message: 'An unexpected error occurred',
};

/** Turns every error that leaves a controller into the API's error body. */
@Catch()
export class ErrorResponseFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorResponseFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const error = toHttpError(exception);
    if (error.status >= 500) this.logger.error(exception);

    const body: ErrorBody = { error: { code: error.code, message: error.message } };
    host.switchToHttp().getResponse<Response>().status(error.status).json(body);
  }
}

function toHttpError(exception: unknown): HttpError {
  for (const [errorClass, status, code] of DOMAIN_ERRORS) {
    if (exception instanceof errorClass) return { status, code, message: exception.message };
  }
  if (exception instanceof HttpException) return fromHttpException(exception);
  return INTERNAL_ERROR;
}

function fromHttpException(exception: HttpException): HttpError {
  const status = exception.getStatus();
  if (status >= 500) return INTERNAL_ERROR;
  // Every 400 the framework raises (failed DTO validation, unparsable JSON) is bad input.
  const code =
    status === HttpStatus.BAD_REQUEST
      ? 'VALIDATION_ERROR'
      : ((HttpStatus[status] as string | undefined) ?? 'HTTP_ERROR');
  return { status, code, message: messageOf(exception) };
}

function messageOf(exception: HttpException): string {
  const response = exception.getResponse();
  if (typeof response === 'string') return response;
  const message = (response as { message?: unknown }).message;
  if (Array.isArray(message)) return message.join('; ');
  return typeof message === 'string' ? message : exception.message;
}
