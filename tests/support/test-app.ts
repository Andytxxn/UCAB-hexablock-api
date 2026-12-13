import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';
import { DATABASE_CONNECTION } from '../../src/main/tokens';
import { TestDatabase } from './doubles/test-database';

/** Replaces any provider of the real module graph, keyed by its injection token. */
export type ProviderOverrides = Map<symbol, unknown>;

/**
 * Boots the real AppModule over the given database. The test owns the database, so the app gets a
 * connection whose close() does nothing and closing the app leaves the database usable.
 * `configure` runs the same set-up steps main.ts applies before the app starts (e.g. Swagger).
 */
export async function startTestApp(
  database: TestDatabase,
  overrides: ProviderOverrides = new Map(),
  configure: (app: INestApplication) => void = () => {},
): Promise<INestApplication<App>> {
  let builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(DATABASE_CONNECTION)
    .useValue({ db: database.db, close: () => Promise.resolve() });
  for (const [token, value] of overrides) {
    builder = builder.overrideProvider(token).useValue(value);
  }
  const app = (await builder.compile()).createNestApplication<INestApplication<App>>();
  configure(app);
  await app.init();
  return app;
}
