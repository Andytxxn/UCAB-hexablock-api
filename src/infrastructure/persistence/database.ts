import { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema';

/** Any Drizzle PostgreSQL database (node-postgres or PGlite) built over this project's schema. */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;
