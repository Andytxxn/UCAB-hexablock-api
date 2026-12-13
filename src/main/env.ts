/** Reads a variable the application cannot start without, failing fast with a clear message. */
export function requireEnv(env: Record<string, string | undefined>, name: string): string {
  const value = env[name];
  if (!value) throw new Error(`Environment variable ${name} is required (see .env.example)`);
  return value;
}
