import { existsSync } from 'node:fs';
import { ChangeUserRoleUseCase } from '../../application/use-cases/change-user-role.use-case';
import { connectDatabase } from '../../infrastructure/persistence/database';
import { DrizzleUserRepository } from '../../infrastructure/persistence/drizzle-user.repository';
import { readDatabaseSettings } from '../database-settings';
import { parseSetRoleArgs } from './set-role-args';

/**
 * Composition root of `npm run user:set-role -- <email> <admin|player>`. Uses the same database
 * settings as the API (DATABASE_URL, or the local PGlite folder).
 */
async function main(): Promise<void> {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const input = parseSetRoleArgs(process.argv.slice(2));

  const connection = await connectDatabase(readDatabaseSettings(process.env));
  try {
    const user = await new ChangeUserRoleUseCase(new DrizzleUserRepository(connection.db)).execute(
      input,
    );
    console.log(`${user.email.value} is now ${user.role}. The user must log in again.`);
  } finally {
    await connection.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
