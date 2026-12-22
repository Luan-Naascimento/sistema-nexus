import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.ts';
import { loadEnv } from '../config/env.ts';
import type { Database } from '../db/ping.ts';

/** Sobe a API para teste. O chamador deve fechar com `app.close()`. */
export function createTestApp(
  db?: Database,
  customize?: (app: FastifyInstance) => void,
): Promise<FastifyInstance> {
  return buildApp({ env: loadEnv({ NODE_ENV: 'test' }), db }).then((app) => {
    customize?.(app);
    return app;
  });
}
