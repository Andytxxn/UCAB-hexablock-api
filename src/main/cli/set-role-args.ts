const USAGE = 'Usage: npm run user:set-role -- <email> <admin|player>';

/** The arguments of `npm run user:set-role`. Their values are checked by the use case. */
export function parseSetRoleArgs(args: readonly string[]): { email: string; role: string } {
  if (args.length !== 2) {
    throw new Error(USAGE);
  }
  const [email, role] = args;
  return { email, role };
}
