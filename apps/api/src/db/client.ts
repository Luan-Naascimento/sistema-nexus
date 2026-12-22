import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

export function createDb(url: string) {
  const pool = new Pool({ connectionString: url, max: 10, connectionTimeoutMillis: 5_000 });
  const db = drizzle(pool);
  return { db, close: () => pool.end() };
}
