import { INestApplication } from '@nestjs/common';

/**
 * Lets browsers on the given origins (e.g. the web build of the game) call the API, sending the
 * bearer token in the Authorization header. Other origins get no CORS headers, so browsers block them.
 */
export function setupCors(app: INestApplication, origins: string[]): void {
  app.enableCors({ origin: origins, allowedHeaders: ['Authorization', 'Content-Type'] });
}

/**
 * Reads the origins allowed to call the API from a browser (CORS_ORIGINS, comma separated).
 * Missing or empty means no cross-origin caller is allowed.
 */
export function readCorsOrigins(env: Record<string, string | undefined>): string[] {
  return (env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}
