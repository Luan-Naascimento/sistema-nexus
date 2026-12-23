import { fileURLToPath } from 'node:url';

/** Pasta com os arquivos SQL gerados pelo drizzle-kit (`pnpm db:generate`). */
export const MIGRATIONS_FOLDER = fileURLToPath(new URL('../../drizzle', import.meta.url));
