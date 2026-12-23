import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { loadEnv } from '../config/env.ts';
import { createDb } from './client.ts';
import { MIGRATIONS_FOLDER } from './migrate.ts';

const env = loadEnv(process.env);
const database = createDb(env.DATABASE_URL);
try {
  await migrate(database.db, { migrationsFolder: MIGRATIONS_FOLDER });
  console.log('Migrações aplicadas.');
} finally {
  await database.close();
}
