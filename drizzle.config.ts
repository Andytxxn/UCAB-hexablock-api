import { defineConfig } from 'drizzle-kit';

// `db:generate` only reads the schema. `db:migrate` targets PostgreSQL when DATABASE_URL is set and
// the local PGlite folder otherwise, the same rule the application follows at start-up.
const databaseUrl = process.env.DATABASE_URL;

export default defineConfig({
  schema: './src/infrastructure/persistence/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  ...(databaseUrl
    ? { dbCredentials: { url: databaseUrl } }
    : {
        driver: 'pglite',
        dbCredentials: { url: process.env.PGLITE_DATA_DIR ?? './.data/pglite' },
      }),
});
