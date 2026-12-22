import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { PgliteDatabase } from 'drizzle-orm/pglite';

/** Qualquer banco Drizzle que a API aceita: node-postgres (real) ou PGlite (testes). */
export type Database = NodePgDatabase | PgliteDatabase;

export async function pingDatabase(db: Database): Promise<void> {
  await db.execute(sql`select 1`);
}
