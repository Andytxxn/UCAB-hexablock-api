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
