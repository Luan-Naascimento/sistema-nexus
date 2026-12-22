import { buildApp } from './app.ts';
import { loadEnv } from './config/env.ts';
import { createDb } from './db/client.ts';

async function main(): Promise<void> {
  const env = loadEnv(process.env);
  const database = createDb(env.DATABASE_URL);
  const app = await buildApp({ env, db: database.db });

  let closing = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (closing) return;
    closing = true;
    app.log.info({ signal }, 'encerrando');
    try {
      await app.close();
      await database.close();
      process.exit(0);
    } catch (error) {
      app.log.error({ err: error }, 'falha ao encerrar');
      process.exit(1);
    }
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  await app.listen({ port: env.PORT, host: env.HOST });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
