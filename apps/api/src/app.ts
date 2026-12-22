import { randomUUID } from 'node:crypto';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Env } from './config/env.ts';
import type { Database } from './db/ping.ts';
import { healthRoutes } from './modules/health/routes.ts';
import { registerErrorHandling } from './plugins/errors.ts';
import { registerSecurity } from './plugins/security.ts';

export interface BuildAppOptions {
  env: Env;
  db?: Database;
}

export async function buildApp({ env, db }: BuildAppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      env.NODE_ENV === 'test'
        ? false
        : {
            level: env.LOG_LEVEL,
            redact: [
              'req.headers.authorization',
              'req.headers.cookie',
              'res.headers["set-cookie"]',
            ],
          },
    // O id vem sempre de nós: confiar em um cabeçalho do cliente permitiria forjar logs.
    requestIdHeader: false,
    genReqId: () => randomUUID(),
  });

  registerErrorHandling(app);
  await registerSecurity(app);
  await app.register(healthRoutes, { prefix: '/api', db });

  return app;
}
