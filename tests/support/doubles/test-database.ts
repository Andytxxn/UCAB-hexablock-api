import {
  connectDatabase,
  DatabaseConnection,
} from '../../../src/infrastructure/persistence/database';

export type TestDatabase = DatabaseConnection;

/** A fresh in-memory PGlite with every migration applied. One per test keeps tests independent. */
export function createTestDatabase(): Promise<TestDatabase> {
  return connectDatabase({ kind: 'pglite' });
}
