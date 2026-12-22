import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';

/** Postgres de verdade rodando em memória, para testes que precisam de banco. */
export async function createTestDb() {
  const client = new PGlite();
  await client.waitReady;
  return { db: drizzle(client), close: () => client.close() };
}
