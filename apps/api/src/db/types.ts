import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';

/**
 * Banco Drizzle que a API aceita: node-postgres (real) ou PGlite (testes).
 * O resto do código só conhece este tipo, nunca o driver.
 */
export type Database = PgDatabase<PgQueryResultHKT, Record<string, never>>;
