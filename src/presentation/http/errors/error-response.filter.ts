import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { ForbiddenError } from '../../../application/aspects/forbidden-error';
import { NotAuthenticatedError } from '../../../application/aspects/not-authenticated-error';
import { InvalidLeaderboardQueryError } from '../../../domain/leaderboard/leaderboard-errors';
import { InvalidLevelError, LevelNotFoundError } from '../../../domain/levels/level-errors';
import { GameNotFoundError, InvalidProgressError } from '../../../domain/progress/progress-errors';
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

type ErrorClass = abstract new (...args: never[]) => Error;

// Business and authorization errors with a fixed status and code. Anything else is a 500.
const KNOWN_ERRORS: ReadonlyArray<[ErrorClass, number, string]> = [
  [InvalidUserDataError, HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR'],
  [EmailAlreadyTakenError, HttpStatus.CONFLICT, 'EMAIL_TAKEN'],
  [UsernameAlreadyTakenError, HttpStatus.CONFLICT, 'USERNAME_TAKEN'],
  [InvalidCredentialsError, HttpStatus.UNAUTHORIZED, 'INVALID_CREDENTIALS'],
  [InvalidProgressError, HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR'],
  [InvalidLeaderboardQueryError, HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR'],
  [InvalidLevelError, HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR'],
  [GameNotFoundError, HttpStatus.NOT_FOUND, 'GAME_NOT_FOUND'],
  [LevelNotFoundError, HttpStatus.NOT_FOUND, 'LEVEL_NOT_FOUND'],
  [NotAuthenticatedError, HttpStatus.UNAUTHORIZED, 'UNAUTHORIZED'],
  [ForbiddenError, HttpStatus.FORBIDDEN, 'FORBIDDEN'],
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
  for (const [errorClass, status, code] of KNOWN_ERRORS) {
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
