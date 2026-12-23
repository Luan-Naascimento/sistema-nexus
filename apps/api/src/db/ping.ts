import { sql } from 'drizzle-orm';
import type { Database } from './types.ts';

export async function pingDatabase(db: Database): Promise<void> {
  await db.execute(sql`select 1`);
}
